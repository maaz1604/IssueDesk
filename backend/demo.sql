-- Fresh demo databases only. Every demo account uses demo1234.
BEGIN;

INSERT INTO users (name, email, role, password_hash)
SELECT name, email, role, '$2a$10$pwaN8K3vonCgrrrtfVUXNuP.GH.apdA70OMhf2G8bXjKpmUoqikdq'
FROM (VALUES
    ('Alex Morgan', 'agent@issuedesk.test', 'agent'),
    ('Priya Shah', 'priya@issuedesk.test', 'agent'),
    ('Sam Wilson', 'sam@issuedesk.test', 'agent'),
    ('Nina Patel', 'employee@issuedesk.test', 'employee'),
    ('James Lee', 'james@issuedesk.test', 'employee'),
    ('Maya Chen', 'maya@issuedesk.test', 'employee'),
    ('Oliver King', 'oliver@issuedesk.test', 'employee')
) AS accounts(name, email, role);

ALTER SEQUENCE tickets_id_seq RESTART WITH 1025;

INSERT INTO tickets (title, description, priority, status, requester_id, assignee_id, created_at) VALUES
('Update billing software', 'Please update my billing client to the latest version.', 'Medium', 'Resolved', 4, 3, now()-interval '7 days'),
('Laptop battery drains quickly', 'My laptop shuts off after an hour on battery.', 'High', 'In progress', 6, 1, now()-interval '6 days 7 hours'),
('Add a shared mailbox', 'Our new project needs a shared mailbox.', 'Low', 'Resolved', 4, 2, now()-interval '6 days'),
('USB headset replacement', 'The microphone cuts out every few minutes.', 'Low', 'Open', 5, NULL, now()-interval '5 days'),
('Payroll portal access', 'I receive an access denied message on sign-in.', 'High', 'Resolved', 7, 1, now()-interval '4 days 3 hours'),
('Install design tools', 'Please install the approved design apps on my new device.', 'Medium', 'In progress', 4, 3, now()-interval '4 days'),
('Restore archived folder', 'The Q1 reports are missing from the shared drive.', 'Medium', 'Resolved', 6, 2, now()-interval '3 days 2 hours'),
('New keyboard request', 'The space bar on my keyboard is broken.', 'Low', 'Open', 5, NULL, now()-interval '3 days'),
('Set up two-factor authentication', 'I changed phones and need to register the new one.', 'High', 'Resolved', 4, 1, now()-interval '2 days 5 hours'),
('Calendar invites not syncing', 'Invites are visible on my desktop but missing on mobile.', 'Medium', 'In progress', 7, 3, now()-interval '2 days'),
('Request for Adobe license', 'I need Acrobat Pro to edit PDF documents.', 'Low', 'Open', 4, NULL, now()-interval '1 day'),
('Monitor flickering after update', 'The second display flashes when connected to the dock.', 'Medium', 'In progress', 5, 2, now()-interval '9 hours'),
('Password reset for HR portal', 'I am locked out after entering my password incorrectly.', 'High', 'Resolved', 6, 1, now()-interval '6 hours'),
('Wi-Fi disconnects frequently', 'The office network drops during video calls on floor 3.', 'High', 'Open', 7, NULL, now()-interval '4 hours'),
('Printer not responding', 'The reception printer is showing offline on all desktops.', 'Low', 'Resolved', 4, 3, now()-interval '3 hours'),
('Access to shared drive', 'Please grant read access to the marketing folder.', 'Medium', 'Open', 5, 2, now()-interval '1 hour'),
('Outlook not syncing emails', 'My inbox has stopped updating since this morning.', 'Medium', 'In progress', 6, 1, now()-interval '34 minutes'),
('Unable to connect to VPN', 'The VPN connection times out after I enter my login details. I am working from home today.', 'High', 'Open', 4, NULL, now()-interval '12 minutes');

UPDATE tickets SET resolved_at = created_at + interval '1 hour 24 minutes' WHERE status = 'Resolved';

INSERT INTO comments (ticket_id, author_id, message) VALUES
(1041, 1, 'I am checking your mailbox settings. Does Outlook on the web still work?'),
(1039, 3, 'I restarted the print queue. You should be able to print again.');

COMMIT;
