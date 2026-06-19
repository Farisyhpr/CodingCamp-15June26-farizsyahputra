// Feature: todo-life-dashboard — Unit tests for TimerModule
// Tests: formatMMSS

describe('formatMMSS', function () {
  it('returns "00:00" for 0 seconds', function () {
    assert.equal(formatMMSS(0), '00:00');
  });

  it('returns "00:01" for 1 second', function () {
    assert.equal(formatMMSS(1), '00:01');
  });

  it('returns "00:59" for 59 seconds', function () {
    assert.equal(formatMMSS(59), '00:59');
  });

  it('returns "01:00" for 60 seconds', function () {
    assert.equal(formatMMSS(60), '01:00');
  });

  it('returns "01:30" for 90 seconds', function () {
    assert.equal(formatMMSS(90), '01:30');
  });

  it('returns "25:00" for 1500 seconds (25 minutes)', function () {
    assert.equal(formatMMSS(1500), '25:00');
  });

  it('returns "30:00" for 1800 seconds (30 minutes)', function () {
    assert.equal(formatMMSS(1800), '30:00');
  });

  it('returns "59:59" for 3599 seconds', function () {
    assert.equal(formatMMSS(3599), '59:59');
  });

  it('returns "60:00" for 3600 seconds (60 minutes)', function () {
    assert.equal(formatMMSS(3600), '60:00');
  });

  it('returns "120:00" for 7200 seconds (120 minutes)', function () {
    assert.equal(formatMMSS(7200), '120:00');
  });

  it('zero-pads seconds below 10', function () {
    var result = formatMMSS(65); // 1 min 5 sec
    assert.equal(result, '01:05');
  });

  it('zero-pads minutes below 10', function () {
    var result = formatMMSS(9 * 60 + 9); // 9 min 9 sec
    assert.equal(result, '09:09');
  });

  it('seconds part is always exactly 2 digits', function () {
    var secs = [0, 5, 9, 10, 30, 59];
    for (var i = 0; i < secs.length; i++) {
      var result = formatMMSS(secs[i]);
      var secsPart = result.split(':')[1];
      assert.equal(secsPart.length, 2, 'seconds part must be 2 digits for input ' + secs[i]);
    }
  });

  it('output contains exactly one colon separator', function () {
    var result = formatMMSS(90);
    var colonCount = (result.match(/:/g) || []).length;
    assert.equal(colonCount, 1);
  });

  it('minutes value is mathematically correct (floor division)', function () {
    var result = formatMMSS(150); // 2 min 30 sec
    var parts = result.split(':');
    assert.equal(parseInt(parts[0], 10), 2);
    assert.equal(parseInt(parts[1], 10), 30);
  });
});
