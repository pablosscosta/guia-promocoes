import pytest
from django.core.exceptions import ImproperlyConfigured

from guia_de_promocoes import env


class TestGetStr:
    def test_returns_value_when_set(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("SAMPLE", "value")
        assert env.get_str("SAMPLE") == "value"

    def test_uses_default_when_missing(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delenv("SAMPLE", raising=False)
        assert env.get_str("SAMPLE", default="fallback") == "fallback"

    @pytest.mark.parametrize("raw", [None, ""])
    def test_raises_when_required_value_is_missing_or_empty(
        self, monkeypatch: pytest.MonkeyPatch, raw: str | None
    ) -> None:
        if raw is None:
            monkeypatch.delenv("SAMPLE", raising=False)
        else:
            monkeypatch.setenv("SAMPLE", raw)
        with pytest.raises(ImproperlyConfigured, match="SAMPLE"):
            env.get_str("SAMPLE")


class TestGetOptionalStr:
    def test_returns_stripped_value(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("NOTICE", "  Dados fictícios.  ")
        assert env.get_optional_str("NOTICE") == "Dados fictícios."

    def test_missing_means_empty(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delenv("NOTICE", raising=False)
        assert env.get_optional_str("NOTICE") == ""


class TestGetBool:
    @pytest.mark.parametrize("raw", ["1", "true", "True", " yes ", "on"])
    def test_parses_true_values(self, monkeypatch: pytest.MonkeyPatch, raw: str) -> None:
        monkeypatch.setenv("FLAG", raw)
        assert env.get_bool("FLAG", default=False) is True

    @pytest.mark.parametrize("raw", ["0", "false", "FALSE", "no", "off"])
    def test_parses_false_values(self, monkeypatch: pytest.MonkeyPatch, raw: str) -> None:
        monkeypatch.setenv("FLAG", raw)
        assert env.get_bool("FLAG", default=True) is False

    def test_uses_default_when_missing(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delenv("FLAG", raising=False)
        assert env.get_bool("FLAG", default=True) is True

    def test_rejects_unknown_values_instead_of_guessing(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("FLAG", "maybe")
        with pytest.raises(ImproperlyConfigured, match="FLAG"):
            env.get_bool("FLAG", default=False)


class TestGetInt:
    def test_parses_integer(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("NUMBER", "42")
        assert env.get_int("NUMBER", default=0) == 42

    def test_uses_default_when_missing(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delenv("NUMBER", raising=False)
        assert env.get_int("NUMBER", default=7) == 7

    def test_rejects_non_integer(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("NUMBER", "abc")
        with pytest.raises(ImproperlyConfigured, match="NUMBER"):
            env.get_int("NUMBER", default=0)


class TestGetOptionalCoordinates:
    def test_parses_latitude_and_longitude(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("CENTER", " -2.4431, -54.7083 ")
        assert env.get_optional_coordinates("CENTER") == (-2.4431, -54.7083)

    def test_missing_means_none(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delenv("CENTER", raising=False)
        assert env.get_optional_coordinates("CENTER") is None

    @pytest.mark.parametrize("raw", ["-2.44", "a,b", "1,2,3", "91,0", "0,181"])
    def test_rejects_invalid_values(self, monkeypatch: pytest.MonkeyPatch, raw: str) -> None:
        monkeypatch.setenv("CENTER", raw)
        with pytest.raises(ImproperlyConfigured, match="CENTER"):
            env.get_optional_coordinates("CENTER")


class TestGetList:
    def test_splits_on_commas_and_strips_blanks(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("ITEMS", " a.com, b.com ,,")
        assert env.get_list("ITEMS", default=[]) == ["a.com", "b.com"]

    def test_empty_string_means_empty_list(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("ITEMS", "")
        assert env.get_list("ITEMS", default=["x"]) == []

    def test_returns_copy_of_default(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.delenv("ITEMS", raising=False)
        default = ["x"]
        result = env.get_list("ITEMS", default=default)
        result.append("y")
        assert default == ["x"]
