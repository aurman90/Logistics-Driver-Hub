## Packages
(none needed)

## Notes
Uses existing shadcn/ui components already in repo (Input, InputOTP, Dialog, Sheet, Switch, Card, Badge, Toast).
Arabic RTL: driver pages set dir="rtl" at layout level.
Driver OTP auth is simulation; frontend stores session in localStorage key "hemays_driver_session" (phoneNumber + verifiedAt) and still calls /api/driver/me for backend truth.
All fetches use credentials: "include" for cookie auth; driver OTP endpoints also include credentials for consistency.
Templates support {{invoiceNumber}} and {{driverName}} variables (rendered server-side; UI provides preview client-side only).
