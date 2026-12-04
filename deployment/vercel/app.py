from pathlib import Path

from fastapi.responses import FileResponse

from api.main import app

PUBLIC = Path(__file__).resolve().parent / "public"


def frontend():
    return FileResponse(PUBLIC / "index.html")


app.add_api_route(
    "/",
    frontend,
    methods=["GET"],
    include_in_schema=False,
)

# Replace the original API root with the React frontend.
for route in list(app.routes):
    if (
        getattr(route, "path", None) == "/"
        and route.endpoint is not frontend
    ):
        app.routes.remove(route)


for page in (
    "/datasets",
    "/integrity",
    "/outcomes",
    "/models",
    "/experiments",
    "/contribute",
    "/predict",
    "/login",
):
    app.add_api_route(
        page,
        frontend,
        methods=["GET"],
        include_in_schema=False,
    )
