# API Testing Guide

This guide provides step-by-step instructions for testing all API endpoints using cURL.

## Prerequisites

Before testing, ensure:
1. Backend server is running on `http://localhost:3000`
2. PostgreSQL is running with the `finance_db` database
3. You have cURL installed (comes with macOS and most Linux distributions)

---

## 1. Health Check

### Check if API is running

```bash
curl http://localhost:3000/health
```

**Expected Response:**
```json
{
  "status": "OK",
  "message": "Finance backend is running"
}
```

---

## 2. Authentication Tests

### 2.1 Register a new user (Viewer role by default)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "viewer_user",
    "email": "viewer@example.com",
    "password": "password123"
  }'
```

### 2.2 Register an Analyst user (for testing)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "analyst_user",
    "email": "analyst@example.com",
    "password": "password123"
  }'
```

### 2.3 Register an Admin user (for testing)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin_user",
    "email": "admin@example.com",
    "password": "password123"
  }'
```

### 2.4 Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "viewer@example.com",
    "password": "password123"
  }'
```

**Store the returned token for subsequent requests:**

```bash
# Example token (copy the actual token from response)
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 3. User Management Tests (Admin Only)

### 3.1 Get all users

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/users
```

### 3.2 Get a specific user

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/users/1
```

### 3.3 Create a new user (Admin only)

```bash
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "new_analyst",
    "email": "new_analyst@example.com",
    "password": "password123",
    "role_id": 2
  }'
```

**Role IDs:**
- 1 = Viewer
- 2 = Analyst
- 3 = Admin

### 3.4 Update a user (Admin only)

```bash
curl -X PUT http://localhost:3000/api/users/2 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "role_id": 2,
    "status": "active"
  }'
```

### 3.5 Delete a user (Admin only)

```bash
curl -X DELETE http://localhost:3000/api/users/2 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 4. Financial Records Tests

### 4.1 Create a record (Analyst & Admin only)

```bash
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5000.00,
    "type": "income",
    "category": "salary",
    "date": "2024-04-01",
    "description": "Monthly salary"
  }'
```

### 4.2 Create an expense record

```bash
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 150.50,
    "type": "expense",
    "category": "groceries",
    "date": "2024-04-02",
    "description": "Weekly grocery shopping"
  }'
```

### 4.3 Create multiple records for testing

```bash
# Utility income
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 200.00,
    "type": "income",
    "category": "freelance",
    "date": "2024-04-03",
    "description": "Freelance project"
  }'

# Restaurant expense
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 45.75,
    "type": "expense",
    "category": "dining",
    "date": "2024-04-04",
    "description": "Lunch with team"
  }'

# Electricity bill
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 120.00,
    "type": "expense",
    "category": "utilities",
    "date": "2024-04-05",
    "description": "Monthly electricity bill"
  }'
```

### 4.4 Get all records for the authenticated user

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/records
```

### 4.5 Get records with pagination

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/records?page=1&limit=5"
```

### 4.6 Filter records by type

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/records?type=income"
```

### 4.7 Filter records by category

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/records?category=salary"
```

### 4.8 Filter records by date range

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/records?start_date=2024-04-01&end_date=2024-04-30"
```

### 4.9 Combined filters with pagination

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/records?type=expense&category=groceries&page=1&limit=10"
```

### 4.10 Get a specific record

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/records/1
```

### 4.11 Update a record

```bash
curl -X PUT http://localhost:3000/api/records/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5200.00,
    "description": "Updated monthly salary"
  }'
```

### 4.12 Delete a record

```bash
curl -X DELETE http://localhost:3000/api/records/1 \
  -H "Authorization: Bearer $TOKEN"
```

### 4.13 Get all records across all users (Admin only)

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/records/all
```

---

## 5. Dashboard Analytics Tests

### 5.1 Get personal dashboard

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/dashboard
```

**Response includes:**
- Summary (total income, expenses, balance, record count)
- Category-wise breakdown
- Recent activity (last 5 records)
- Monthly trends (last 12 months)

### 5.2 Get system-wide dashboard (Admin only)

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/dashboard/system
```

**Admin dashboard includes:**
- System-wide totals
- Top categories
- Monthly trends across all users
- Users by role breakdown

### 5.3 Get comparison data (Analyst & Admin only)

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/dashboard/comparison?type=income&start_date=2024-01-01&end_date=2024-04-30"
```

**Returns:**
- Total amount
- Record count
- Average amount
- Maximum amount
- Minimum amount

---

## 6. Error Handling Tests

### 6.1 Test validation error (invalid email)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "invalid-email",
    "password": "password123"
  }'
```

### 6.2 Test duplicate user

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "viewer_user",
    "email": "viewer@example.com",
    "password": "password123"
  }'
```

### 6.3 Test authentication error (invalid token)

```bash
curl -H "Authorization: Bearer invalid_token" \
  http://localhost:3000/api/records
```

### 6.4 Test authorization error (Viewer trying to create record)

```bash
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $VIEWER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.00,
    "type": "income",
    "category": "test",
    "date": "2024-04-01"
  }'
```

### 6.5 Test not found error

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/records/99999
```

---

## 7. Complete User Flow Test

Here's a complete flow to test the entire system:

```bash
#!/bin/bash

# 1. Register viewer user
echo "1. Registering viewer user..."
VIEWER_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "viewer_test",
    "email": "viewer_test@example.com",
    "password": "password123"
  }')
echo $VIEWER_RESPONSE

# 2. Login viewer
echo -e "\n2. Logging in viewer..."
VIEWER_LOGIN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "viewer_test@example.com",
    "password": "password123"
  }')
echo $VIEWER_LOGIN
VIEWER_TOKEN=$(echo $VIEWER_LOGIN | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# 3. Register analyst user
echo -e "\n3. Registering analyst user..."
curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "analyst_test",
    "email": "analyst_test@example.com",
    "password": "password123"
  }'

# 4. Login analyst (need to promote first as admin, or login directly)
echo -e "\n4. Logging in analyst..."
ANALYST_LOGIN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "analyst_test@example.com",
    "password": "password123"
  }')
ANALYST_TOKEN=$(echo $ANALYST_LOGIN | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# 5. Try to create record as viewer (should fail)
echo -e "\n5. Viewer trying to create record (should fail)..."
curl -s -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $VIEWER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100,
    "type": "income",
    "category": "test",
    "date": "2024-04-01"
  }'

# 6. Create record as analyst
echo -e "\n6. Analyst creating record..."
curl -s -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $ANALYST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5000,
    "type": "income",
    "category": "salary",
    "date": "2024-04-01",
    "description": "Monthly salary"
  }'

# 7. View personal dashboard
echo -e "\n7. Viewing analyst dashboard..."
curl -s -H "Authorization: Bearer $ANALYST_TOKEN" \
  http://localhost:3000/api/dashboard | jq '.' 
```

---

## Tips for Testing

1. **Use `jq` for pretty-printing JSON:**
   ```bash
   curl ... | jq '.'
   ```

2. **Save token to variable:**
   ```bash
   TOKEN=$(curl ... | jq -r '.token')
   ```

3. **Use different terminals:**
   - Terminal 1: Run backend
   - Terminal 2: Run cURL commands

4. **Test in order:**
   - Start with registration/login
   - Test CRUD operations
   - Test access control
   - Test analytics

---

## Common Issues & Solutions

**Issue:** "Invalid token"
- Solution: Login again and copy the new token

**Issue:** "Unauthorized" (401)
- Solution: Make sure token is in `Authorization: Bearer <token>` format

**Issue:** "Forbidden" (403)
- Solution: Check user role has permission for the action

**Issue:** "Not found" (404)
- Solution: Verify the resource ID exists

---

Happy testing!
