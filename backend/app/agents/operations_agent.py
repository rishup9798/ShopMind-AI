import math
from typing import List

from pydantic import BaseModel, Field

from app.agents.runtime import AgentSpec


class OperationsBriefing(BaseModel):
    summary: str = Field(max_length=2000)
    priorities: List[str] = Field(max_length=10)


def facts(p: dict) -> dict:
    rows = []
    for item in p.get("items", []):
        available, incoming = item["available_quantity"], item.get("incoming_quantity", 0)
        sold, point = item.get("units_sold_30d", 0), item["reorder_point"]
        if available > point:
            continue
        cover = round(available / (sold / 30), 1) if sold else None
        # Covered already if approved incoming stock lifts us above the reorder point
        needed = 0
        if available + incoming <= point:
            needed = max(item["reorder_quantity"], math.ceil(sold) - available - incoming)
        rows.append({
            "product_id": item["product_id"],
            "product_name": item["name"],
            "available_quantity": available,
            "incoming_quantity": incoming,
            "reorder_point": point,
            "units_sold_30d": sold,
            "days_of_cover": cover,
            "inventory_status": "Out of stock" if available <= 0 else "Low stock",
            "recommended_reorder_quantity": needed,
        })
    rows.sort(key=lambda r: (r["days_of_cover"] if r["days_of_cover"] is not None else 1e9, r["available_quantity"]))
    return {
        "total_sku_evaluated": len(p.get("items", [])),
        "skus_requiring_action": sum(r["recommended_reorder_quantity"] > 0 for r in rows),
        "recommendations": rows,
    }


def demo(_: dict, f: dict) -> dict:
    todo = [r for r in f["recommendations"] if r["recommended_reorder_quantity"]]
    return {
        "summary": (f"{len(todo)} of {f['total_sku_evaluated']} products need a reorder "
                    "(at or below reorder point with too little incoming stock)."),
        "priorities": [
            f"{r['product_name']}: order {r['recommended_reorder_quantity']} "
            + (f"(about {r['days_of_cover']} days of cover)" if r["days_of_cover"] is not None
               else "(no sales in the last 30 days)")
            for r in todo[:10]
        ],
    }


SPEC = AgentSpec(
    key="operations", name="Retail Operations Manager", task_type="inventory_optimization",
    result_type="operations_optimization",
    role="Retail Operations Manager",
    goal="Tell the team which products to reorder first.",
    backstory="You prioritise replenishment from real stock and sales figures. A person approves every reorder.",
    task="Write a short briefing and ordered priorities for the computed reorder list. Do not change quantities.",
    tool_name="stock_snapshot", tool_description="Returns stock levels, sales and computed reorder quantities.",
    output_model=OperationsBriefing, facts=facts, demo=demo,
    is_empty=lambda p: not any(i["available_quantity"] <= i["reorder_point"] for i in p.get("items", [])),
)
