from fastapi import Depends
from app.core.security import get_current_user, require_roles, UserToken

async def get_farmer_user(current_user: UserToken = Depends(get_current_user)) -> UserToken:
    return current_user

async def get_admin_user(current_user: UserToken = Depends(require_roles(["ADMIN"]))) -> UserToken:
    return current_user
