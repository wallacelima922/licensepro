from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Pydantic Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(ObjectId()))
    email: EmailStr
    access_level: str  # admin, vip, gratis, empresarial

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    access_level: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(ObjectId()))
    name: str
    project_code: str
    type: str  # pago, gratuito
    ownerId: Optional[str] = None  # None for admin projects, userId for empresarial projects

class ProjectCreate(BaseModel):
    name: str
    project_code: str
    type: str
    ownerId: Optional[str] = None

class License(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(ObjectId()))
    license_key: str
    userId: str
    projectId: str
    domain_or_identifier: str
    expiration_date: datetime
    is_active: bool
    created_at: datetime

class LicenseCreate(BaseModel):
    projectId: str
    domain_or_identifier: str
    expiration_days: int = 365

class ValidateLicenseRequest(BaseModel):
    key: str
    project_code: str
    domain_or_identifier: str

# Helper Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: timedelta = timedelta(days=7)):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"email": email}, {"_id": 0, "password_hash": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(user: User = Depends(get_current_user)):
    if user.access_level != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Auth Routes
@api_router.post("/auth/login")
async def login(user_login: UserLogin):
    user = await db.users.find_one({"email": user_login.email})
    if not user or not verify_password(user_login.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user["email"]})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "access_level": user["access_level"]
        }
    }

@api_router.get("/auth/user", response_model=User)
async def get_user(user: User = Depends(get_current_user)):
    return user

# User Management (Admin Only)
@api_router.get("/users", response_model=List[User])
async def get_users(admin: User = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.post("/users", response_model=User)
async def create_user(user_create: UserCreate, admin: User = Depends(require_admin)):
    existing = await db.users.find_one({"email": user_create.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_create.model_dump()
    password = user_dict.pop("password")
    user_dict["password_hash"] = hash_password(password)
    user_dict["id"] = str(ObjectId())
    
    await db.users.insert_one(user_dict)
    user_dict.pop("password_hash")
    return User(**user_dict)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: User = Depends(require_admin)):
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

# Project Management
@api_router.get("/projects", response_model=List[Project])
async def get_projects(user: User = Depends(get_current_user)):
    # Admin sees all projects
    if user.access_level == "admin":
        projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    # Empresarial sees only their own projects
    elif user.access_level == "empresarial":
        projects = await db.projects.find({"ownerId": user.id}, {"_id": 0}).to_list(1000)
    # VIP and Gratis see only admin projects (ownerId: None)
    else:
        projects = await db.projects.find({"$or": [{"ownerId": None}, {"ownerId": {"$exists": False}}]}, {"_id": 0}).to_list(1000)
    return projects

@api_router.post("/projects", response_model=Project)
async def create_project(project_create: ProjectCreate, user: User = Depends(get_current_user)):
    # Only admin and empresarial can create projects
    if user.access_level not in ["admin", "empresarial"]:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    existing = await db.projects.find_one({"project_code": project_create.project_code})
    if existing:
        raise HTTPException(status_code=400, detail="Project code already exists")
    
    project_dict = project_create.model_dump()
    project_dict["id"] = str(ObjectId())
    
    # If empresarial, set ownerId to user.id
    if user.access_level == "empresarial":
        project_dict["ownerId"] = user.id
    else:
        # Admin projects have no owner (available to all)
        project_dict["ownerId"] = None
    
    await db.projects.insert_one(project_dict)
    return Project(**project_dict)

@api_router.put("/projects/{project_id}", response_model=Project)
async def update_project(project_id: str, project_update: ProjectCreate, user: User = Depends(get_current_user)):
    # Find the project first
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    if user.access_level == "admin":
        # Admin can update any project
        pass
    elif user.access_level == "empresarial" and project.get("ownerId") == user.id:
        # Empresarial can only update their own projects
        pass
    else:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    project_dict = project_update.model_dump()
    # Preserve ownerId
    project_dict["ownerId"] = project.get("ownerId")
    
    result = await db.projects.find_one_and_update(
        {"id": project_id},
        {"$set": project_dict},
        return_document=True
    )
    result.pop("_id", None)
    return Project(**result)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: User = Depends(get_current_user)):
    # Find the project first
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    if user.access_level == "admin":
        # Admin can delete any project
        pass
    elif user.access_level == "empresarial" and project.get("ownerId") == user.id:
        # Empresarial can only delete their own projects
        pass
    else:
        raise HTTPException(status_code=403, detail="Permission denied")
    
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"message": "Project deleted successfully"}

# License Management
@api_router.get("/licenses", response_model=List[License])
async def get_licenses(user: User = Depends(get_current_user)):
    query = {} if user.access_level == "admin" else {"userId": user.id}
    licenses = await db.licenses.find(query, {"_id": 0}).to_list(1000)
    
    for lic in licenses:
        if isinstance(lic.get('expiration_date'), str):
            lic['expiration_date'] = datetime.fromisoformat(lic['expiration_date'])
        if isinstance(lic.get('created_at'), str):
            lic['created_at'] = datetime.fromisoformat(lic['created_at'])
    
    return licenses

@api_router.post("/licenses/generate", response_model=License)
async def generate_license(license_create: LicenseCreate, user: User = Depends(get_current_user)):
    # Get project
    project = await db.projects.find_one({"id": license_create.projectId}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check if user has access to this project
    if user.access_level == "empresarial":
        # Empresarial can only generate licenses for their own projects
        if project.get("ownerId") != user.id:
            raise HTTPException(status_code=403, detail="You can only generate licenses for your own projects")
    elif user.access_level == "gratis":
        # Gratis can only use admin free projects
        if project["type"] != "gratuito" or project.get("ownerId") is not None:
            raise HTTPException(status_code=403, detail="Free users can only generate licenses for free projects")
    elif user.access_level == "vip":
        # VIP can only use admin projects (not empresarial projects)
        if project.get("ownerId") is not None:
            raise HTTPException(status_code=403, detail="You don't have access to this project")
    
    # Check if license already exists for this domain
    existing = await db.licenses.find_one({
        "userId": user.id,
        "projectId": license_create.projectId,
        "domain_or_identifier": license_create.domain_or_identifier
    })
    if existing:
        raise HTTPException(status_code=400, detail="License already exists for this domain")
    
    # Create license
    license_key = str(uuid.uuid4())
    expiration_date = datetime.now(timezone.utc) + timedelta(days=license_create.expiration_days)
    
    license_dict = {
        "id": str(ObjectId()),
        "license_key": license_key,
        "userId": user.id,
        "projectId": license_create.projectId,
        "domain_or_identifier": license_create.domain_or_identifier,
        "expiration_date": expiration_date.isoformat(),
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.licenses.insert_one(license_dict)
    license_dict['expiration_date'] = expiration_date
    license_dict['created_at'] = datetime.fromisoformat(license_dict['created_at'])
    return License(**license_dict)

@api_router.patch("/licenses/{license_id}/toggle")
async def toggle_license(license_id: str, user: User = Depends(get_current_user)):
    query = {"id": license_id}
    if user.access_level != "admin":
        query["userId"] = user.id
    
    license = await db.licenses.find_one(query)
    if not license:
        raise HTTPException(status_code=404, detail="License not found")
    
    new_status = not license["is_active"]
    await db.licenses.update_one({"id": license_id}, {"$set": {"is_active": new_status}})
    return {"is_active": new_status}

@api_router.delete("/licenses/{license_id}")
async def delete_license(license_id: str, user: User = Depends(get_current_user)):
    query = {"id": license_id}
    if user.access_level != "admin":
        query["userId"] = user.id
    
    result = await db.licenses.delete_one(query)
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="License not found")
    return {"message": "License deleted successfully"}

# Public Validation Endpoint
@api_router.post("/public/validate")
async def validate_license(request: ValidateLicenseRequest):
    # Find license by key
    license = await db.licenses.find_one({"license_key": request.key}, {"_id": 0})
    if not license:
        raise HTTPException(
            status_code=401,
            detail={"status": "INVALIDO", "motivo": "License key not found"}
        )
    
    # Check if active
    if not license["is_active"]:
        raise HTTPException(
            status_code=401,
            detail={"status": "INVALIDO", "motivo": "License is inactive"}
        )
    
    # Check expiration
    expiration = datetime.fromisoformat(license["expiration_date"]) if isinstance(license["expiration_date"], str) else license["expiration_date"]
    if expiration < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=401,
            detail={"status": "INVALIDO", "motivo": "License expired"}
        )
    
    # Validate project code
    project = await db.projects.find_one({"id": license["projectId"]}, {"_id": 0})
    if not project or project["project_code"] != request.project_code:
        raise HTTPException(
            status_code=401,
            detail={"status": "INVALIDO", "motivo": "Mismatched Project"}
        )
    
    # Validate domain/identifier
    if license["domain_or_identifier"] != request.domain_or_identifier:
        raise HTTPException(
            status_code=401,
            detail={"status": "INVALIDO", "motivo": "Domain Mismatch"}
        )
    
    return {
        "status": "VALIDO",
        "message": "Licença OK",
        "project": project["name"],
        "expires_at": expiration.isoformat()
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Initialize default admin user on startup
@app.on_event("startup")
async def init_db():
    admin = await db.users.find_one({"email": "admin@license.com"})
    if not admin:
        admin_dict = {
            "id": str(ObjectId()),
            "email": "admin@license.com",
            "password_hash": hash_password("admin123"),
            "access_level": "admin"
        }
        await db.users.insert_one(admin_dict)
        logger.info("Default admin user created: admin@license.com / admin123")
