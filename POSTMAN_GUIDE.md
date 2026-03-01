# Postman Collection Guide

## Setup Instructions

1. **Import the Collection**
   - Open Postman
   - Click "Import" (top-left)
   - Select `postman-collection.json` from the project root
   - Click "Import"

2. **Configure Variables**
   - The collection includes default variables:
     - `baseUrl`: http://localhost:3000 (adjust if needed)
     - `orgId`: Leave empty, will be populated after creating an organization
     - `fleetId`: Leave empty, will be populated after creating a fleet
     - `deviceId`: Device ID like "DEVICE-001"
     - `imageId`: Image ID from images list
     - `jobId`: Flash job ID from flash operations

## Typical Workflow

### 1. Authentication

- **Register User** → Create a new account
- **Login User** → Authenticate (sets session cookie)

### 2. Organization Management

- **List User Organizations** → See all orgs you belong to
- **Create Organization** → Create a new organization
  - Copy the returned `_id` and set as `{{orgId}}` variable
- **Delete Organization** → Remove an organization

### 3. Fleet Management

- **List Fleets in Organization** → View all fleets in the org
- **Create Fleet** → Create a new fleet
  - Copy the returned `_id` and set as `{{fleetId}}` variable
- **Delete Fleet** → Remove a fleet

### 4. Device Management

- **Register Device** → Add a device to a fleet
  - Use a unique device ID like "DEVICE-001"
  - Set `{{deviceId}}` to the returned value
- **List Devices in Fleet** → View all devices
- **Remove Device** → Delete a device from the fleet

### 5. Image Management

- **Upload Image** → Add a firmware image to a fleet
  - In Postman, click "select files" in the file field and choose a binary file
  - Set the version field (e.g., "1.0.0")
  - Copy the returned `_id` and set as `{{imageId}}` variable
- **List Images in Fleet** → View all images
- **Download Image** → Download a firmware image
- **Delete Image** → Remove an image

### 6. Device-Image Binding

- **Bind Image to Device** → Assign a firmware image to a device
  - Uses `{{deviceId}}` and `{{imageId}}`

### 7. Flash Operations

- **Start Flash Job** → Begin OTA update to multiple devices
- **Get Flash Job Status** → Check job progress

## Notes

- All requests (except auth/register) require authentication (session cookie from login)
- Organization operations are scoped - you can only manage orgs you're a member of
- Fleet names must be unique within an organization
- Device IDs must be globally unique
- Images are scoped to fleets
- Devices can only be in one fleet at a time
