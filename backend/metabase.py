from fastapi import APIRouter, HTTPException
import os
import jwt
import time
import httpx

secret_key = os.getenv("METABASE_SECRET_KEY")
api_key = os.getenv("METABASE_API_KEY")
metabase_instance = os.getenv("METABASE_INSTANCE")
dashboard_id = os.getenv("METABASE_DASHBOARD_ID", "1")
question_id = os.getenv("METABASE_QUESTION_ID", "37")

router = APIRouter()


@router.post("/dashboard")
async def get_embed_url_dashboard():
    try:
        async with httpx.AsyncClient() as client:
            dashboard_response = await client.get(
                f"{metabase_instance}/api/dashboard/{dashboard_id}",
                headers={"x-api-key": api_key},
            )
            dashboard_response.raise_for_status()
            entity_id = dashboard_response.json()["entity_id"]
    except httpx.HTTPStatusError:
        raise HTTPException(status_code=502, detail="Failed to fetch dashboard from Metabase")
    except Exception:
        raise HTTPException(status_code=502, detail="Failed to fetch dashboard from Metabase")

    embed_params = {
        "resource": {"dashboard": entity_id},
        "params": {},
        "exp": round(time.time()) + 600,
    }

    token = jwt.encode(embed_params, secret_key, algorithm="HS256")
    signed_embed_url = f"{metabase_instance}/embed/dashboard/{token}?filter=true"
    return {"url": signed_embed_url}


@router.post("/question")
async def get_embed_url_question():
    try:
        async with httpx.AsyncClient() as client:
            question_response = await client.get(
                f"{metabase_instance}/api/card/{question_id}",
                headers={"x-api-key": api_key},
            )
            question_response.raise_for_status()
            entity_id = question_response.json()["entity_id"]
    except httpx.HTTPStatusError:
        raise HTTPException(status_code=502, detail="Failed to fetch question from Metabase")
    except Exception:
        raise HTTPException(status_code=502, detail="Failed to fetch question from Metabase")

    embed_params = {
        "resource": {"question": entity_id},
        "params": {},
        "exp": round(time.time()) + 600,
    }

    token = jwt.encode(embed_params, secret_key, algorithm="HS256")
    signed_embed_url = f"{metabase_instance}/embed/question/{token}?filter=true"
    return {"url": signed_embed_url}
