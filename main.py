from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse
from starlette.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv
import os

# Your agent import
from agent.agentic_workflow import GraphBuilder

load_dotenv()

app = FastAPI()

# ✅ CORS (important for frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ HTML Templates
templates = Jinja2Templates(directory="templates")


# ✅ Request Model
class QueryRequest(BaseModel):
    question: str


# ✅ Serve HTML Page
@app.get("/", response_class=HTMLResponse)
def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


# ✅ API Endpoint (Your Agent Logic)
@app.post("/query")
async def query_travel_agent(query: QueryRequest):
    try:
        print("User Query:", query.question)

        # Build graph
        graph = GraphBuilder(model_provider="groq")
        react_app = graph()

        # Save graph image (optional)
        png_graph = react_app.get_graph().draw_mermaid_png()
        with open("my_graph.png", "wb") as f:
            f.write(png_graph)

        print(f"Graph saved in {os.getcwd()}")

        # Prepare input
        messages = {"messages": [query.question]}

        # Run agent
        output = react_app.invoke(messages)

        # Extract final response
        if isinstance(output, dict) and "messages" in output:
            final_output = output["messages"][-1].content
        else:
            final_output = str(output)

        return {"answer": final_output}

    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": str(e)}
        )