import sqlite3
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.types import interrupt
from langgraph.checkpoint.sqlite import SqliteSaver
from backend.agents import ideation, research

class State(TypedDict, total=False):
    project_id: int
    brief: dict
    ideas: list
    selected_ids: list
    notes: str
    selected_ideas: list
    research: dict

def ideation_node(state: State):
    out = ideation.generate_ideas(state["brief"])
    return {"ideas": [i.model_dump() for i in out.ideas]}

def human_checkpoint_1(state: State):
    # Genuinely pauses the graph until resumed with Command(resume=...)
    decision = interrupt({"checkpoint": "idea_selection", "ideas": state["ideas"]})
    return {"selected_ids": decision["selected_ids"], "selected_ideas": decision["selected_ideas"], "notes": decision.get("notes", "")}

def research_node(state: State):
    return {"research": {str(i["id"]): research.research_idea(i, state["brief"]) for i in state["selected_ideas"]}}

def build_graph(checkpoint_path: str):
    conn = sqlite3.connect(checkpoint_path, check_same_thread=False)
    g = StateGraph(State)
    g.add_node("ideation", ideation_node)
    g.add_node("human_approval_1", human_checkpoint_1)
    g.add_edge(START, "ideation")
    g.add_edge("ideation", "human_approval_1")
    g.add_node("research", research_node)
    g.add_edge("human_approval_1", "research")
    g.add_edge("research", END)  # Phase 4+ extends: validation -> checkpoint 2 -> planner
    return g.compile(checkpointer=SqliteSaver(conn))

def thread_config(project_id: int):
    return {"configurable": {"thread_id": f"project-{project_id}"}}
