-- One-time password reset code (stored hashed), its expiry and wrong-attempt counter.
alter table users add column reset_code_hash varchar(255);
alter table users add column reset_code_expires_at timestamp;
alter table users add column reset_attempts integer not null default 0;
