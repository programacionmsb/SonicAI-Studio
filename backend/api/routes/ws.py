import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from loguru import logger

from backend.services.job_manager import job_manager

router = APIRouter()


@router.websocket("/ws/{job_id}")
async def websocket_job(ws: WebSocket, job_id: str):
    await ws.accept()
    logger.debug(f"WebSocket conectado: job={job_id}")

    # Envía el estado actual inmediatamente
    state = job_manager.get_job(job_id)
    if state:
        await ws.send_json(
            {
                "job_id": state.job_id,
                "status": state.status,
                "progress": state.progress,
                "message": state.message,
                "tracks": state.tracks,
                "error": state.error,
            }
        )
        if state.status in ("done", "error"):
            await ws.close()
            return
    else:
        await ws.send_json({"job_id": job_id, "status": "not_found", "progress": 0, "message": ""})
        await ws.close()
        return

    q = job_manager.subscribe(job_id)
    try:
        while True:
            try:
                msg = await asyncio.wait_for(q.get(), timeout=5.0)
                await ws.send_json(msg)
                if msg.get("status") in ("done", "error"):
                    break
            except asyncio.TimeoutError:
                # Ping para mantener la conexión viva
                try:
                    await ws.send_json({"type": "ping"})
                except Exception:
                    break
    except WebSocketDisconnect:
        logger.debug(f"WebSocket desconectado: job={job_id}")
    except Exception as e:
        logger.warning(f"WebSocket error job={job_id}: {e}")
    finally:
        job_manager.unsubscribe(job_id, q)
        logger.debug(f"WebSocket cerrado: job={job_id}")
