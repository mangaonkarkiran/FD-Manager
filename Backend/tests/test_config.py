import pytest

from app.config import _environment_file


def test_development_environment_uses_development_env_file():
    assert _environment_file("development") == ".env.development"


def test_production_environment_uses_separate_env_file():
    assert _environment_file("production") == ".env.production"


def test_unknown_environment_is_rejected():
    with pytest.raises(ValueError, match="APP_ENV"):
        _environment_file("staging")
