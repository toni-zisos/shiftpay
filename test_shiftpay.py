from shiftpay import hourly_rate, night_hours, shift_pay


def test_hourly_rate():
    assert hourly_rate("1", 1250, 40) == 7.5
    assert hourly_rate("2", 40, 40) == 6.0
    assert hourly_rate("3", 7, 40) == 7


def test_night_hours():
    assert night_hours(18 * 60, 23 * 60) == 1.0
    assert night_hours(20 * 60, 26 * 60) == 4.0
    assert night_hours(10 * 60, 14 * 60) == 0
    assert night_hours(4 * 60, 8 * 60) == 2.0


def test_shift_pay():
    assert round(shift_pay(18 * 60, 23 * 60, 7, 6.3, False, False, 0.40), 2) == 36.58
    assert round(shift_pay(18 * 60, 23 * 60, 7, 6.3, True, False, 0.40), 2) == 60.2
    assert round(shift_pay(10 * 60, 14 * 60, 5.5, 5, False, True, 0.40), 2) == 30.8
    assert round(shift_pay(10 * 60, 14 * 60, 5.5, 5, True, True, 0.40), 2) == 45.8
    assert round(shift_pay(10 * 60, 14 * 60, 5.5, 5, False, True, 0.10), 2) == 24.2