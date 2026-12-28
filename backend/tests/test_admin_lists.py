"""Audit paging/filtering/sorting and the server registry rules."""

from datetime import datetime, timedelta, timezone

import pytest

from app.database.session import session_scope
from app.models.entities import AuditLog, Server

START = datetime(2026, 12, 25, 21, 0, tzinfo=timezone.utc)  # 26 Dec, 00:00 in Istanbul


@pytest.fixture
def audit(app_env, seed_user, auth_headers, client):
    admin, _ = seed_user("root", role="admin")
    with session_scope() as s:
        for i in range(25):
            s.add(
                AuditLog(
                    occurred_at=START + timedelta(hours=i),
                    user_id=admin if i % 2 else None,
                    event_type="backup.failed" if i % 5 == 0 else "auth.login",
                    outcome="failure" if i % 5 == 0 else "success",
                    details={"n": i},
                )
            )
        s.commit()

    def get(**params):
        r = client.get("/audit", headers=auth_headers(admin), params=params)
        assert r.status_code == 200, r.text
        body = r.json()
        return [row["details"]["n"] for row in body["items"]], body["total"], body["items"]

    get.headers = auth_headers(admin)
    return get


def test_pages_cover_every_row_once(audit):
    seen = []
    for offset in range(0, 30, 10):
        numbers, total, _ = audit(limit=10, offset=offset)
        assert total == 25
        seen += numbers
    assert seen == list(range(24, -1, -1))


def test_pages_do_not_overlap_when_sorted_by_equal_values(audit):
    seen = []
    for offset in range(0, 30, 10):
        seen += audit(limit=10, offset=offset, sort="outcome", order="asc")[0]
    assert sorted(seen) == list(range(25))
    assert seen[:5] == [20, 15, 10, 5, 0]


def test_sorting_both_ways(audit):
    assert audit(order="asc")[0] == list(range(25))
    rows = audit(sort="event_type", order="desc")[2]
    assert [r["event_type"] for r in rows] == ["backup.failed"] * 5 + ["auth.login"] * 20


def test_filters_combine_and_count(audit):
    numbers, total, _ = audit(event_type="backup.failed", outcome="failure", limit=2)
    assert (numbers, total) == ([20, 15], 5)
    assert audit(event_type="backup.failed", outcome="success")[1] == 0


def test_date_range_uses_the_offset_that_was_sent(audit):
    day = {"since": "2026-12-26T00:00:00+03:00", "until": "2026-12-27T00:00:00+03:00"}
    numbers, total, _ = audit(**day)
    assert total == 24 and max(numbers) == 23
    assert audit(since="2026-12-26T21:00:00Z")[0] == [24]
    assert audit(until="2026-12-25T21:00:00")[1] == 0


def test_user_names_are_included(audit):
    rows = audit(limit=2)[2]
    assert [r["username"] for r in rows] == [None, "root"]


def test_filter_menu_lists_what_occurs(audit, client):
    r = client.get("/audit/filters", headers=audit.headers)
    assert r.json() == {
        "event_types": ["auth.login", "backup.failed"],
        "outcomes": ["failure", "success"],
    }


@pytest.mark.parametrize("bad", ["sort=details", "order=up", "offset=-1", "since=yesterday"])
def test_bad_parameters_are_refused(audit, client, bad):
    assert client.get(f"/audit?{bad}", headers=audit.headers).status_code == 422


def test_filter_menu_is_admin_only(app_env, seed_user, auth_headers, client):
    user, _ = seed_user("ayse")
    assert client.get("/audit/filters", headers=auth_headers(user)).status_code == 403
    assert client.get("/audit/filters").status_code == 401


def test_server_values_are_trimmed_and_blank_ones_refused(app_env, seed_user, auth_headers, client):
    admin, _ = seed_user("root", role="admin")
    h = auth_headers(admin)
    good = {"name": " Okul ", "host": " mssql ", "port": 1433, "auth_type": "sql"}
    r = client.post("/servers", headers=h, json=good)
    assert (r.status_code, r.json()["name"], r.json()["host"]) == (201, "Okul", "mssql")
    url = f"/servers/{r.json()['id']}"
    for bad in (
        {"name": "   "},
        {"host": "   "},
        {"host": "a;UID=x"},
        {"host": "h,1434"},
        {"port": 0},
    ):
        assert (
            client.post("/servers", headers=h, json={**good, "name": "B", **bad}).status_code == 422
        )
        assert client.patch(url, headers=h, json=bad).status_code == 422
    assert client.patch(url, headers=h, json={"port": 1500}).json()["port"] == 1500


def test_internal_discovery_server_is_not_listed(app_env, seed_user, auth_headers, client):
    user, _ = seed_user("ayse")
    with session_scope() as s:
        s.add(Server(name="ephemeral-discovery", host="h", port=1433, auth_type="sql"))
        s.add(Server(name="Okul", host="h", port=1433, auth_type="sql"))
        s.commit()
    r = client.get("/servers", headers=auth_headers(user))
    assert [s["name"] for s in r.json()] == ["Okul"]
