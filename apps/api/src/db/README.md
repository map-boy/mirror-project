# db

Opens the SQLite file and brings it up to date. Why SQLite: [ADR 0008](../../../../docs/adr/0008-sqlite-for-the-pilot.md).

To change the database, add a new entry at the end of `MIGRATIONS`. Never edit an old one: real databases have already run it.
