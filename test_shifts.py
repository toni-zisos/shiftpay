from shifts import hourly_rate, night_hours


def test_hourly_rate():
    assert hourly_rate("1", 1250, 40) == 7.5
    assert hourly_rate("2", 40, 40) == 6.0
    assert hourly_rate("3", 7, 40) == 7


def test_night_hours():
        assert night_hours(18 * 60, 23 * 60) == 1.0
        assert night_hours(20 * 60, 26 * 60) == 4.0
        assert night_hours(10 * 60, 14 * 60) == 0
        assert night_hours(4 * 60, 8 * 60) == 2.0