from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserBase(BaseModel):
    name: str = Field(..., json_schema_extra={"example": "Farmer Name"})
    email: EmailStr = Field(..., json_schema_extra={"example": "farmer@example.com"})
    phone: Optional[str] = Field(None, json_schema_extra={"example": "+919876543210"})
    preferredLanguage: str = Field("en", json_schema_extra={"example": "kn"}, description="Language code: en, kn, hi, te, ta, ml, mr")
    role: str = Field("FARMER", json_schema_extra={"example": "FARMER"})


class UserCreate(UserBase):
    userId: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    preferredLanguage: Optional[str] = None


class UserLanguageUpdate(BaseModel):
    preferredLanguage: str = Field(..., json_schema_extra={"example": "kn"})


class UserResponse(UserBase):
    userId: str
    createdAt: str
    updatedAt: str

    class Config:
        from_attributes = True
