import { randomUUID } from "node:crypto";
import { Pool } from "pg";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required.");
  const pool = new Pool({ connectionString: url, ssl: process.env.CI ? false : { rejectUnauthorized: true }, max: 1 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const patient = await client.query(
      "INSERT INTO users(full_name,email,password_hash,role) VALUES('Booking Test Patient',$1,'test-only-hash','patient') RETURNING id",
      ["booking-test-" + randomUUID() + "@example.invalid"]
    );
    const department = await client.query("SELECT id FROM departments WHERE slug='general-medicine'");
    if (!department.rows[0]) throw new Error("General Medicine department seed is missing.");
    const doctor = await client.query(
      "INSERT INTO doctors(full_name,department_id,specialization) VALUES('Booking Test Doctor',$1,'General Medicine') RETURNING id",
      [department.rows[0].id]
    );
    const appointmentDate = new Date();
    appointmentDate.setUTCDate(appointmentDate.getUTCDate() + 7);
    const date = appointmentDate.toISOString().slice(0,10);
    const day = appointmentDate.getUTCDay();
    await client.query(
      "INSERT INTO doctor_availability(doctor_id,day_of_week,start_time,end_time,slot_minutes) VALUES($1,$2,'09:00','10:00',30)",
      [doctor.rows[0].id,day]
    );
    const first = await client.query(
      "INSERT INTO appointments(booking_reference,patient_id,doctor_id,department_id,appointment_date,appointment_time,reason) VALUES($1,$2,$3,$4,$5,'09:00','Integration test') RETURNING id",
      ["MC-TEST-" + randomUUID().slice(0,8),patient.rows[0].id,doctor.rows[0].id,department.rows[0].id,date]
    );
    let duplicateRejected = false;
    await client.query("SAVEPOINT duplicate_slot_check");
    try {
      await client.query(
        "INSERT INTO appointments(booking_reference,patient_id,doctor_id,department_id,appointment_date,appointment_time,reason) VALUES($1,$2,$3,$4,$5,'09:00','Duplicate slot test')",
        ["MC-DUP-" + randomUUID().slice(0,8),patient.rows[0].id,doctor.rows[0].id,department.rows[0].id,date]
      );
    } catch (error) {
      if ((error as {code?:string}).code !== "23505") throw error;
      duplicateRejected = true;
      await client.query("ROLLBACK TO SAVEPOINT duplicate_slot_check");
    }
    await client.query("RELEASE SAVEPOINT duplicate_slot_check");
    if (!duplicateRejected) throw new Error("Concurrent active bookings were not protected by the unique slot index.");
    const noticeKey = "booking-test:" + first.rows[0].id;
    const noticeOne = await client.query(
      "INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key) VALUES($1,$2,'test','Test notification','Test body',$3) ON CONFLICT(idempotency_key) DO NOTHING RETURNING id",
      [patient.rows[0].id,first.rows[0].id,noticeKey]
    );
    const noticeTwo = await client.query(
      "INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key) VALUES($1,$2,'test','Test notification','Test body',$3) ON CONFLICT(idempotency_key) DO NOTHING RETURNING id",
      [patient.rows[0].id,first.rows[0].id,noticeKey]
    );
    if (noticeOne.rowCount !== 1 || noticeTwo.rowCount !== 0) throw new Error("Notification idempotency check failed.");
    console.log("Booking integration passed: valid slot insert, duplicate slot rejection and idempotent notifications.");
  } finally {
    await client.query("ROLLBACK");
    client.release();
    await pool.end();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
