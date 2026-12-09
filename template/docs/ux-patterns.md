# UX pattern catalogue

Companion of `docs/ux-rules.md`. Each pattern has a target (the rule) and a list of the views that already follow it. A view that does not follow it is a deviation with an id. Goal: zero open deviations. Active only when `.foreman.json` has `"ux": {"enabled": true}`.

Update this file in the same commit as a rule change (target column) and whenever a view is built or fixed (views and deviations).

## Patterns

| Pattern | Target (rule) | Views that follow it |
|---|---|---|
| List row | K1, K4 | |
| Edit | K2 | |
| Delete | K3, S2 | |
| Menu "···" | K1, K4, N3 | |
| Drag | K5, S5 | |
| Create | K6, K10 | |
| Save | K7, K9, S8, S9 | |
| Header | K8, U1, U2 | |
| Filter | K9, U6 | |
| Primary button | U1 | |
| Dialog | K2, N2, S4 | |
| Icon-button accessibility | K11, K4 | |
| Inactive state | N1, S1 | |
| Optimistic update | S10 | |
| Loading indicator | S11 | |

## Deviations

Id format `<rule>-<pattern>-<n>`, for example `K-EDIT-1`. Remove a row when the view is fixed and move the view into the table above.

| Id | View | Pattern | What differs | Target pattern | Status (open / fixed) |
|---|---|---|---|---|---|
