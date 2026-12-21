/* Preserve the original 30-day database floor and the first promised deadline. */
ALTER TABLE task72_protection ADD COLUMN extension_days INTEGER NOT NULL DEFAULT 0 CHECK(extension_days BETWEEN 0 AND 335);
ALTER TABLE task73_policy ADD COLUMN notice_days INTEGER NOT NULL DEFAULT 7 CHECK(notice_days BETWEEN 7 AND 90);
CREATE VIEW task72_protection_deadlines AS
 SELECT subject,observed_at,generation,deadline+extension_days*86400000 AS deadline FROM task72_protection;
CREATE TRIGGER task72_extension_fixed BEFORE UPDATE OF extension_days ON task72_protection
 WHEN NEW.extension_days<>OLD.extension_days BEGIN SELECT RAISE(ABORT,'PROTECTION_IMMUTABLE'); END;
CREATE TRIGGER task72_extended_cleanup_guard BEFORE INSERT ON task72_cleanup
 WHEN EXISTS(SELECT 1 FROM task72_protection_deadlines p WHERE p.generation=NEW.generation AND p.subject=NEW.subject AND p.deadline>unixepoch('subsec')*1000 AND p.deadline-p.observed_at>2592000000)
 BEGIN SELECT RAISE(ABORT,'STORAGE_PROTECTED'); END;
