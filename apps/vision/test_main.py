import base64

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from detector import Person, overlap
from main import create_app


class FakeDetector:
    def __init__(self, person: Person | None) -> None:
        self.person = person

    def find(self, image: np.ndarray) -> Person | None:
        return self.person


def jpeg(width: int = 60, height: int = 80) -> bytes:
    return cv2.imencode(".jpg", np.full((height, width, 3), 128, np.uint8))[1].tobytes()


def send(client: TestClient, data: bytes, kind: str = "image/jpeg"):
    return client.post("/vision-api/read", content=data, headers={"content-type": kind})


@pytest.fixture
def person() -> Person:
    mask = np.zeros((80, 60), bool)
    mask[10:70, 20:40] = True
    return Person(joints=np.tile([30.0, 40.0, 0.9], (17, 1)), mask=mask)


def test_returns_joints_and_outline(person: Person) -> None:
    with TestClient(create_app(FakeDetector(person))) as client:
        assert client.get("/vision-api/health").json() == {"ok": True, "abroad": False}
        body = send(client, jpeg()).json()["person"]
    assert len(body["joints"]) == 17
    assert body["joints"][0] == pytest.approx({"x": 0.5, "y": 0.5, "visibility": 0.9})
    png = np.frombuffer(base64.b64decode(body["mask"]), np.uint8)
    assert np.array_equal(cv2.imdecode(png, cv2.IMREAD_GRAYSCALE) > 127, person.mask)


def test_says_when_pictures_go_abroad() -> None:
    with TestClient(create_app(FakeDetector(None), abroad=True)) as client:
        assert client.get("/vision-api/health").json() == {"ok": True, "abroad": True}


def test_empty_room() -> None:
    with TestClient(create_app(FakeDetector(None))) as client:
        assert send(client, jpeg()).json() == {"person": None}


def test_refuses_bad_input() -> None:
    with TestClient(create_app(FakeDetector(None))) as client:
        assert send(client, b"not a picture").status_code == 400
        assert send(client, b"").status_code == 400
        assert send(client, jpeg(), "text/plain").status_code == 415
        assert send(client, b"x" * 1_000_001).status_code == 413
        assert send(client, jpeg(1400, 100)).status_code == 413


def test_saves_and_logs_nothing(person: Person, tmp_path, monkeypatch, caplog, capsys) -> None:
    monkeypatch.chdir(tmp_path)
    opened: list[str] = []
    real_open = open

    def spy(file, mode="r", *args, **kwargs):
        if any(letter in str(mode) for letter in "wax+"):
            opened.append(str(file))
        return real_open(file, mode, *args, **kwargs)

    monkeypatch.setattr("builtins.open", spy)
    with TestClient(create_app(FakeDetector(person))) as client:
        assert send(client, jpeg()).status_code == 200
    assert opened == []
    assert list(tmp_path.iterdir()) == []
    assert "joints" not in caplog.text + capsys.readouterr().out


def test_overlap() -> None:
    box = np.array([0, 0, 10, 10])
    assert overlap(box, box) == 1
    assert overlap(box, box + 20) == 0
    assert overlap(box, np.array([5, 0, 15, 10])) == pytest.approx(1 / 3)
