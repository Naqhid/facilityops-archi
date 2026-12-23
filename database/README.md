# Database scripts

Oracle 12c or later (identity columns). Run in order:

| Order | File | Run as | Purpose |
|---|---|---|---|
| 1 | `01_create_user.sql` | SYSTEM / ADMIN, connected to the pluggable database | Creates the FACILITYOPS schema user (prompts for a password) |
| 2 | `02_schema.sql` | FACILITYOPS | 11 tables, constraints, indexes, sequences, updated_at triggers |
| 3 | `03_sample_data.sql` | FACILITYOPS | Demo data |
| 4 | `04_procedures.sql` | FACILITYOPS | PL/SQL procedures |

Each script ends with a verification query. Full explanation: `docs/phase2-database.md`.
