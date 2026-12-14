import { db, query } from "@/lib/db";

export const TIME_ZONE = "Africa/Lagos";
export const APPOINTMENT_STATUSES = ["pending","confirmed","checked_in","completed","cancelled","no_show"] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUSES[number];

export function makeBookingReference() {
  const date = new Date();
  const day = date.toISOString().slice(2,10).replaceAll("-","");
  const random = Math.random().toString(36).slice(2,7).toUpperCase();
  return "MC-" + day + "-" + random;
}

export async function listAvailableSlots(doctorId: string, date: string) {
  const { rows } = await query<{ start_time: string; end_time: string; slot_minutes: number; day_of_week: number }>(
    "SELECT start_time::text,end_time::text,slot_minutes,day_of_week FROM doctor_availability WHERE doctor_id=$1 AND day_of_week=EXTRACT(DOW FROM $2::date)::int AND is_active=true ORDER BY start_time",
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
    await client.query("COMMIT");
    return result.rows[0];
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
