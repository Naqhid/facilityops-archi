-- =============================================================================
-- 01_create_user.sql
-- Creates the FACILITYOPS schema owner.
--
-- RUN AS : a DBA user (SYSTEM or ADMIN), connected to the pluggable database
--          that will hold the application (not the CDB root).
-- RUN ONCE, before 02_schema.sql.
--
-- The password is never stored in this file. SQL*Plus / SQLcl / SQL Developer
-- will prompt for it. Use the same value for the DB_PASSWORD environment
-- variable that Spring Boot reads.
-- =============================================================================

ACCEPT fo_password CHAR PROMPT 'Enter password for the FACILITYOPS user: ' HIDE

-- DEFAULT TABLESPACE: "USERS" exists in a standard Oracle install. If your
-- database uses a different default data tablespace, change it here.
CREATE USER facilityops
    IDENTIFIED BY "&fo_password"
    DEFAULT TABLESPACE users
    TEMPORARY TABLESPACE temp
    QUOTA UNLIMITED ON users;

-- Least privilege: only what the application schema needs to own its objects.
-- No DBA role, no access to other schemas.
GRANT CREATE SESSION   TO facilityops;
GRANT CREATE TABLE     TO facilityops;
GRANT CREATE SEQUENCE  TO facilityops;
GRANT CREATE PROCEDURE TO facilityops;
GRANT CREATE TRIGGER   TO facilityops;
GRANT CREATE VIEW      TO facilityops;

-- Verify
SELECT username, account_status, default_tablespace
FROM   dba_users
WHERE  username = 'FACILITYOPS';
