from pydantic import BaseModel, Field

from app.agents.runtime import AgentSpec


class CompetitorCommentary(BaseModel):
    summary: str = Field(max_length=2000)
    recommended_action: str = Field(max_length=1000)


def facts(p: dict) -> dict:
    ours = p["our_price"]
    rows = [{
        "competitor_name": o["competitor"],
        "competitor_product": o["product"],
        "competitor_price": o["price"],
        "price_difference": round(o["price"] - ours, 2),
        "difference_percent": round((o["price"] - ours) / ours * 100, 1),
        "features": o.get("features") or {},
        "data_source": o.get("source") or "Not stated",
        "source_url": o.get("url"),
        "observed_on": o.get("observed_on"),
    } for o in p.get("offers", [])]
    if not rows:
        position = "No data"
    else:
        average = sum(r["competitor_price"] for r in rows) / len(rows)
        position = "Below market" if ours < average * 0.97 else "Above market" if ours > average * 1.03 else "In line"
    return {"product_analyzed": p["name"], "our_price": ours, "competitors": rows, "market_position": position}


def demo(p: dict, f: dict) -> dict:
    rows = f["competitors"]
    if not rows:
        return {"summary": "No competitor prices are recorded for this product.",
                "recommended_action": "Add competitor prices with their source, then run this again."}
    cheaper = sum(r["price_difference"] < 0 for r in rows)
    action = {"Below market": "There may be room to raise the price; check with the pricing agent.",
              "Above market": "Justify the premium or review the price with the pricing agent.",
              "In line": "No price action indicated by the recorded data."}[f["market_position"]]
    return {"summary": (f"Compared with {len(rows)} recorded offer(s): {cheaper} priced below ours, "
                        f"{len(rows) - cheaper} at or above."),
            "recommended_action": action}


SPEC = AgentSpec(
    key="competitor", name="Competitor Intelligence Analyst", task_type="competitor_benchmarking",
    result_type="competitor_analysis",
    role="Competitor Intelligence Analyst",
    goal="Explain how our offer compares with recorded competitor offers.",
    backstory="You only discuss competitors that appear in the records, and you respect their stated sources.",
    task="Summarise the price and feature comparison and recommend one action.",
    tool_name="competitor_records", tool_description="Returns recorded competitor offers and their sources.",
    output_model=CompetitorCommentary, facts=facts, demo=demo, is_empty=lambda p: not p.get("offers"),
)
