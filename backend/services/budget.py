from backend.schemas.validation import BudgetAssumptions

def compute_budget(a: BudgetAssumptions, weeks: int, team_size: int, project_budget: float, currency: str) -> dict:
    """Deterministic. All money inputs are founder-editable assumptions (default 0), never vendor quotes."""
    dev_hours = round(weeks * team_size * a.hours_per_person_per_week, 1)
    dev_cost = dev_hours * a.hourly_rate
    one_time = dev_cost + a.one_time_tools
    monthly = a.monthly_hosting + a.monthly_database + a.monthly_ai_inference + a.monthly_marketing
    subtotal = one_time + monthly * a.months_of_runway
    contingency = subtotal * a.contingency_pct / 100
    total = round(subtotal + contingency, 2)
    return {"currency": currency, "dev_hours": dev_hours, "development_cost": round(dev_cost, 2),
            "one_time_total": round(one_time, 2), "monthly_operating": round(monthly, 2),
            "runway_months": a.months_of_runway, "contingency": round(contingency, 2), "total": total,
            "project_budget": project_budget, "within_budget": total <= project_budget,
            "basis": (f"{weeks} roadmap weeks x {team_size} people x {a.hours_per_person_per_week} h/week = {dev_hours} h; "
                      f"development = hours x hourly rate; total = one-time + {a.months_of_runway} x monthly + {a.contingency_pct}% contingency. "
                      "All prices are your assumptions, not vendor quotes."),
            "all_prices_zero": all(v == 0 for v in (a.hourly_rate, a.one_time_tools, monthly))}
