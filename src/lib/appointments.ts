import { db, query } from "@/lib/db";
import { randomBytes } from "node:crypto";

export const TIME_ZONE = "Africa/Lagos";
export const APPOINTMENT_STATUSES = ["pending","confirmed","checked_in","completed","cancelled","no_show"] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUSES[number];

export function makeBookingReference() {
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:TIME_ZONE}).format(new Date()).slice(2).replaceAll("-","");
  const random = randomBytes(3).toString("hex").toUpperCase().slice(0,5);
  return "MC-" + day + "-" + random;
}

export async function listAvailableSlots(doctorId: string, date: string) {
  const { rows } = await query<{ start_time: string; end_time: string; slot_minutes: number; day_of_week: number }>(
    "SELECT start_time::text,end_time::text,slot_minutes,day_of_week FROM doctor_availability WHERE doctor_id=$1 AND day_of_week=EXTRACT(DOW FROM $2::date)::int AND is_active=true AND EXISTS(SELECT 1 FROM doctors WHERE id=$1 AND is_active=true) ORDER BY start_time",
    [doctorId,date]
  );
  const booked = await query<{ appointment_time: string }>(
    "SELECT appointment_time::text FROM appointments WHERE doctor_id=$1 AND appointment_date=$2 AND status IN ('pending','confirmed','checked_in')",
    [doctorId,date]
  );
  const occupied = new Set(booked.rows.map(row => row.appointment_time.slice(0,5)));
  const slots: string[] = [];
  for (const window of rows) {
    const [sh,sm] = window.start_time.slice(0,5).split(":").map(Number);
    const [eh,em] = window.end_time.slice(0,5).split(":").map(Number);
    let minute = sh*60+sm;
    const end = eh*60+em;
    while (minute + window.slot_minutes <= end) {
      const value = String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
      if (!occupied.has(value)) slots.push(value);
      minute += window.slot_minutes;
    }
  }
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:TIME_ZONE}).format(new Date());
  if(date===today){
    const now=new Intl.DateTimeFormat("en-GB",{timeZone:TIME_ZONE,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());
    return slots.filter(slot=>slot>now);
  }
  return slots;
}

export async function createAppointment(input: {
  patientId:string; doctorId:string; date:string; time:string; reason:string; message:string;
}) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const doctor = await client.query<{department_id:string;is_active:boolean}>(
      "SELECT department_id,is_active FROM doctors WHERE id=$1 FOR UPDATE",[input.doctorId]
    );
    if (!doctor.rows[0] || !doctor.rows[0].is_active) throw new Error("DOCTOR_UNAVAILABLE");
    const slot = await client.query(
      "SELECT id FROM doctor_availability WHERE doctor_id=$1 AND day_of_week=EXTRACT(DOW FROM $2::date)::int AND is_active=true AND start_time <= $3::time AND end_time > ($3::time + interval '1 minute') AND MOD(EXTRACT(EPOCH FROM ($3::time-start_time))/60,slot_minutes)=0 LIMIT 1",
      [input.doctorId,input.date,input.time]
    );
    if (!slot.rows[0]) throw new Error("INVALID_APPOINTMENT_SLOT");
    const reference = makeBookingReference();
    const result = await client.query(
      "INSERT INTO appointments (booking_reference,patient_id,doctor_id,department_id,appointment_date,appointment_time,reason,patient_message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,booking_reference,status,appointment_date,appointment_time",
      [reference,input.patientId,input.doctorId,doctor.rows[0].department_id,input.date,input.time,input.reason,input.message]
    );
    const appointment = result.rows[0];
    await client.query(
      "INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key) VALUES($1,$2,'appointment_booked','Booking request received',$3,$4) ON CONFLICT(idempotency_key) DO NOTHING",
      [input.patientId, appointment.id, "Your appointment request " + appointment.booking_reference + " has been received and is waiting for confirmation.", "appointment:" + appointment.id + ":patient:booked"]
    );
    await client.query(
      `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
       SELECT id,$1::uuid,'new_booking','New appointment request',$2,'appointment:'||$1::text||':staff:'||id::text
       FROM users WHERE is_active=true AND role IN ('admin','receptionist')
       ON CONFLICT(idempotency_key) DO NOTHING`,
      [appointment.id, "A new appointment request " + appointment.booking_reference + " needs review."]
    );
    await client.query(
      `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
       SELECT user_id,$1::uuid,'new_booking','New appointment assigned',$2,'appointment:'||$1::text||':doctor:'||user_id::text
       FROM doctors WHERE id=$3 AND user_id IS NOT NULL
       ON CONFLICT(idempotency_key) DO NOTHING`,
      [appointment.id, "You have a new appointment request " + appointment.booking_reference + ".", input.doctorId]
    );
    await client.query(
      "INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,'APPOINTMENT_BOOKED','appointment',$2,$3::jsonb)",
      [input.patientId, appointment.id, JSON.stringify({ bookingReference: appointment.booking_reference })]
    );
    await client.query("COMMIT");
    return appointment;
  } catch (error) {
    await client.query("ROLLBACK");
    if ((error as {code?:string}).code === "23505") throw new Error("SLOT_ALREADY_BOOKED");
    throw error;
  } finally {
    client.release();
  }
}
export async function rescheduleAppointment(input: { id:string; patientId:string; date:string; time:string }) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query<{doctor_id:string;status:string}>(
      `SELECT doctor_id,status FROM appointments
       WHERE id=$1 AND patient_id=$2
         AND ((appointment_date + appointment_time) AT TIME ZONE 'Africa/Lagos') > now() + interval '24 hours'
       FOR UPDATE`,
      [input.id,input.patientId]
    );
    if (!existing.rows[0]) throw new Error("RESCHEDULE_NOT_ALLOWED");
    if (!["pending","confirmed"].includes(existing.rows[0].status)) throw new Error("RESCHEDULE_NOT_ALLOWED");
    const slot = await client.query(
      `SELECT id FROM doctor_availability
       WHERE doctor_id=$1
         AND day_of_week=EXTRACT(DOW FROM $2::date)::int
         AND is_active=true
         AND start_time <= $3::time
         AND end_time > ($3::time + interval '1 minute')
         AND MOD(EXTRACT(EPOCH FROM ($3::time-start_time))/60,slot_minutes)=0
       LIMIT 1`,
      [existing.rows[0].doctor_id,input.date,input.time]
    );
    if (!slot.rows[0]) throw new Error("INVALID_APPOINTMENT_SLOT");
    const updated = await client.query(
      `UPDATE appointments SET appointment_date=$3,appointment_time=$4,status='pending'
       WHERE id=$1 AND patient_id=$2
       RETURNING id,booking_reference,status,appointment_date,appointment_time,doctor_id`,
      [input.id,input.patientId,input.date,input.time]
    );
    await client.query("COMMIT");
    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    if ((error as {code?:string}).code === "23505") throw new Error("SLOT_ALREADY_BOOKED");
    throw error;
  } finally {
    client.release();
  }
}
