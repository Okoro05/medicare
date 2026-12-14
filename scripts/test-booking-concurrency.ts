import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db, query } from "../src/lib/db";
import { createAppointment } from "../src/lib/appointments";

async function main() {
  const suffix = randomUUID();
  const patientEmails = [`booking-race-a-${suffix}@example.invalid`, `booking-race-b-${suffix}@example.invalid`];
  let patientIds: string[] = [];
  let doctorId: string | undefined;
  let appointmentIds: string[] = [];

  try {
    for (const email of patientEmails) {
      const { rows } = await query<{ id: string }>(
        "INSERT INTO users(full_name,email,password_hash,role) VALUES('Concurrent Booking Test', $1, 'test-only-hash', 'patient') RETURNING id",
        [email]
      );
      patientIds.push(rows[0]!.id);
    }

    const { rows: departments } = await query<{ id: string }>("SELECT id FROM departments WHERE slug='general-medicine' LIMIT 1");
    assert.ok(departments[0], "General Medicine department must exist");

    const { rows: doctors } = await query<{ id: string }>(
      "INSERT INTO doctors(full_name,department_id,specialization) VALUES('Concurrent Booking Test Doctor',$1,'General Medicine') RETURNING id",
      [departments[0].id]
    );
    doctorId = doctors[0]!.id;

    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 14);
    const appointmentDate = date.toISOString().slice(0, 10);
    const dayOfWeek = date.getUTCDay();

    await query(
      "INSERT INTO doctor_availability(doctor_id,day_of_week,start_time,end_time,slot_minutes) VALUES($1,$2,'09:00','10:00',30)",
      [doctorId, dayOfWeek]
    );

    const attempts = await Promise.allSettled(patientIds.map(patientId => createAppointment({
      patientId,
      doctorId: doctorId!,
      date: appointmentDate,
      time: "09:00",
      reason: "Concurrent booking integration test",
      message: "",
    })));

    const successful = attempts.filter(result => result.status === "fulfilled");
    const rejected = attempts.filter(result => result.status === "rejected");
    assert.equal(successful.length, 1, "exactly one concurrent booking must succeed");
    assert.equal(rejected.length, 1, "the competing booking must be rejected");
    const rejection = rejected[0] as PromiseRejectedResult;
    assert.equal((rejection.reason as Error).message, "SLOT_ALREADY_BOOKED");

    const { rows } = await query<{ id: string }>(
      "SELECT id FROM appointments WHERE doctor_id=$1 AND appointment_date=$2 AND appointment_time='09:00' AND status IN ('pending','confirmed','checked_in')",
      [doctorId, appointmentDate]
    );
    assert.equal(rows.length, 1, "only one active appointment may occupy the slot");
    appointmentIds = rows.map(row => row.id);
    console.log("Concurrent booking test passed: one winner, one conflict, one active slot.");
  } finally {
    if (appointmentIds.length) {
      await query("DELETE FROM audit_logs WHERE entity_id = ANY($1::uuid[])", [appointmentIds]);
      await query("DELETE FROM appointments WHERE id = ANY($1::uuid[])", [appointmentIds]);
    }
    if (doctorId) {
      await query("DELETE FROM doctor_availability WHERE doctor_id=$1", [doctorId]);
      await query("DELETE FROM doctors WHERE id=$1", [doctorId]);
    }
    if (patientIds.length) await query("DELETE FROM users WHERE id = ANY($1::uuid[])", [patientIds]);
    await db.end();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
