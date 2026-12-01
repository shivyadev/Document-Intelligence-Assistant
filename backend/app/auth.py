import os
from dotenv import load_dotenv
from clerk_backend_api import AuthenticateRequestOptions, authenticate_request
from fastapi import HTTPException, Request

from app.config import CLERK_AUTHORIZED_PARTIES

load_dotenv()


def require_user(request: Request) -> str:
    state = authenticate_request(
        request,
        AuthenticateRequestOptions(
            secret_key=os.environ["CLERK_SECRET_KEY"],
            authorized_parties=CLERK_AUTHORIZED_PARTIES,
            accepts_token=["session_token"],
        ),
    )
    if not state.is_signed_in:
        raise HTTPException(status_code=401, detail="Not signed in")
    return state.payload["sub"]