# UI Wireframes

## 1. Login Page

Purpose: Allow users to access the system.

Fields:
- Email
- Password

Buttons:
- Login
- Register

---

## 2. Dashboard Page

Purpose: Show overall project quality and bug statistics.

Displays:
- Total bugs
- Open bugs
- Closed bugs
- Critical bugs
- Bug Zero status
- Module risk prediction

Layout:

[ Dashboard ]

Total Bugs: 25  
Open Bugs: 8  
Closed Bugs: 12  
Critical Bugs: 2  

Bug Zero Status: Not Achieved

High Risk Modules:
- Authentication
- Dashboard

---

## 3. Bug List Page

Purpose: Allow users to view and filter bugs.

Displays:
- Bug ID
- Title
- Status
- Priority
- Severity
- Module
- Assigned Developer

Filters:
- Status
- Priority
- Severity
- Module
- Assigned To

Buttons:
- Create New Bug
- View Details

---

## 4. Create Bug Page

Purpose: Allow testers or users to report a new bug.

Fields:
- Title
- Description
- Project
- Module
- Severity
- Priority
- Assigned To

Button:
- Submit Bug

---

## 5. Bug Detail Page

Purpose: Show full information about one bug.

Displays:
- Title
- Description
- Status
- Priority
- Severity
- Project
- Module
- Created By
- Assigned To
- Created Date
- Updated Date

Actions:
- Update status
- Reassign developer
- Add comment
- Close bug
- Reopen bug

---

## 6. Developer PSP Dashboard

Purpose: Show personal software process metrics for each developer.

Displays:
- Bugs assigned
- Bugs resolved
- Bugs reopened
- Average resolution time
- Personal productivity summary

---

## 7. Module Risk Page

Purpose: Predict which modules are more likely to contain bugs.

Displays:

| Module         | Total Bugs | Critical Bugs | Reopened Bugs | Risk   |
|----------------|-----------:|--------------:|--------------:|--------|
| Authentication | 15         | 4             | 3             | High   |
| Dashboard      | 7          | 1             | 1             | Medium |
| User Profile   | 2          | 0             | 0             | Low    |