// Feature: todo-life-dashboard — Unit tests for TaskModule
// Tests: _validate, _isDuplicate

describe('TaskModule._validate', function () {

  it('returns valid:true for a normal non-empty title', function () {
    var result = TaskModule._validate('Buy groceries');
    assert.equal(result.valid, true);
  });

  it('returns valid:true for a title that is exactly 255 characters', function () {
    var title = 'a'.repeat(255);
    var result = TaskModule._validate(title);
    assert.equal(result.valid, true);
  });

  it('returns valid:false for an empty string', function () {
    var result = TaskModule._validate('');
    assert.equal(result.valid, false);
    assert.ok(result.message, 'message should be present');
  });

  it('returns valid:false for a whitespace-only string', function () {
    var result = TaskModule._validate('   ');
    assert.equal(result.valid, false);
    assert.ok(result.message, 'message should be present');
  });

  it('returns valid:false for a title exceeding 255 characters', function () {
    var title = 'b'.repeat(256);
    var result = TaskModule._validate(title);
    assert.equal(result.valid, false);
    assert.ok(result.message, 'message should be present');
  });

  it('returns valid:true for a title that has surrounding whitespace trimmed to valid length', function () {
    var title = '  hello  ';
    var result = TaskModule._validate(title);
    assert.equal(result.valid, true);
  });

  it('returns valid:false when trimmed title is empty (whitespace-only with tabs/newlines)', function () {
    var result = TaskModule._validate('\t\n  ');
    assert.equal(result.valid, false);
  });

});

describe('TaskModule._isDuplicate', function () {

  // Helper: directly push tasks into the exposed _tasks array
  function seedTasks(taskList) {
    // Clear existing entries
    TaskModule._tasks.length = 0;
    taskList.forEach(function (t) {
      TaskModule._tasks.push(t);
    });
  }

  it('returns false when task list is empty', function () {
    seedTasks([]);
    assert.equal(TaskModule._isDuplicate('anything'), false);
  });

  it('returns true for an exact case match', function () {
    seedTasks([{ id: '1', title: 'Buy milk', completed: false, createdAt: 1 }]);
    assert.equal(TaskModule._isDuplicate('Buy milk'), true);
  });

  it('returns true for a different-case match (case-insensitive)', function () {
    seedTasks([{ id: '1', title: 'Buy Milk', completed: false, createdAt: 1 }]);
    assert.equal(TaskModule._isDuplicate('buy milk'), true);
  });

  it('returns true for a trim-aware match (extra spaces)', function () {
    seedTasks([{ id: '1', title: 'Buy Milk', completed: false, createdAt: 1 }]);
    assert.equal(TaskModule._isDuplicate('  Buy Milk  '), true);
  });

  it('returns false for a genuinely different title', function () {
    seedTasks([{ id: '1', title: 'Buy Milk', completed: false, createdAt: 1 }]);
    assert.equal(TaskModule._isDuplicate('Buy Eggs'), false);
  });

  it('returns false when excludeId matches the only task with that title (edit own title)', function () {
    seedTasks([{ id: '42', title: 'Buy Milk', completed: false, createdAt: 1 }]);
    assert.equal(TaskModule._isDuplicate('buy milk', '42'), false);
  });

  it('returns true when another task (not excludeId) has the same title', function () {
    seedTasks([
      { id: '1', title: 'Buy Milk', completed: false, createdAt: 1 },
      { id: '2', title: 'Walk Dog', completed: false, createdAt: 2 },
    ]);
    // Editing task 2, but title conflicts with task 1
    assert.equal(TaskModule._isDuplicate('buy milk', '2'), true);
  });

  it('returns false when excludeId matches the conflicting task', function () {
    seedTasks([
      { id: '1', title: 'Buy Milk', completed: false, createdAt: 1 },
    ]);
    // Editing task 1 with its own title — should NOT be a duplicate
    assert.equal(TaskModule._isDuplicate('BUY MILK', '1'), false);
  });

});
