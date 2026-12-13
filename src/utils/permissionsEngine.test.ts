import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DECISION_PATTERN_PRESETS,
  INITIAL_PERMISSION_RULES,
  applyDecisionPatternPreset,
  applyPermissionPatch,
  evaluatePermission,
  parsePermissionAdvisorResponse,
  summarizePermissionPolicy,
} from './permissionsEngine';

test('safetyLocked rules remain hard_deny even when applying presets or AI advisor patches', () => {
  const afterAutonomous = applyDecisionPatternPreset(INITIAL_PERMISSION_RULES, 'autonomous-software');
  const p3Rule = afterAutonomous.find((r) => r.id === 'perm-hw-67tb-factory-p3');
  const forbiddenRule = afterAutonomous.find((r) => r.id === 'perm-hw-forbidden-rails');
  assert.equal(p3Rule?.policy, 'hard_deny');
  assert.equal(forbiddenRule?.policy, 'hard_deny');

  const patchAttempt = applyPermissionPatch(afterAutonomous, {
    'perm-hw-67tb-factory-p3': 'auto_allow',
    'perm-ide-write-workspace': 'require_confirm',
  });
  assert.equal(patchAttempt.skippedLocked.includes('perm-hw-67tb-factory-p3'), true);
  assert.equal(patchAttempt.changedCount, 1);
  assert.equal(
    patchAttempt.updated.find((r) => r.id === 'perm-hw-67tb-factory-p3')?.policy,
    'hard_deny'
  );
  assert.equal(
    patchAttempt.updated.find((r) => r.id === 'perm-ide-write-workspace')?.policy,
    'require_confirm'
  );
});

test('evaluatePermission handles auto_allow, ask_session (before & after approval), require_confirm, and hard_deny', () => {
  const autoRes = evaluatePermission(INITIAL_PERMISSION_RULES, 'perm-debug-read-probes', []);
  assert.equal(autoRes.allowedImmediately, true);
  assert.equal(autoRes.requiresPrompt, false);
  assert.equal(autoRes.hardBlocked, false);

  const sessBefore = evaluatePermission(INITIAL_PERMISSION_RULES, 'perm-ide-write-workspace', []);
  assert.equal(sessBefore.allowedImmediately, false);
  assert.equal(sessBefore.requiresPrompt, true);

  const sessAfter = evaluatePermission(INITIAL_PERMISSION_RULES, 'perm-ide-write-workspace', [
    'perm-ide-write-workspace',
  ]);
  assert.equal(sessAfter.allowedImmediately, true);
  assert.equal(sessAfter.requiresPrompt, false);

  const confirmRes = evaluatePermission(INITIAL_PERMISSION_RULES, 'perm-hw-flash-lpc', ['perm-hw-flash-lpc']);
  assert.equal(confirmRes.allowedImmediately, false);
  assert.equal(confirmRes.requiresPrompt, true);

  const denyRes = evaluatePermission(INITIAL_PERMISSION_RULES, 'perm-hw-67tb-factory-p3', []);
  assert.equal(denyRes.hardBlocked, true);
  assert.equal(denyRes.allowedImmediately, false);
});

test('parsePermissionAdvisorResponse extracts valid overrides and ignores invalid policy strings', () => {
  const raw = '```json\n{"patternName":"Fast Safe Bench","summary":"Auto software, confirm flash","questionsToReview":["Keep 67TB audio locked?"],"recommendedOverrides":{"perm-app-evolve-stock":"auto_allow","perm-hw-flash-lpc":"require_confirm","perm-ide-write-workspace":"invalid_val"}}\n```';
  const parsed = parsePermissionAdvisorResponse(raw);
  assert.equal(parsed.patternName, 'Fast Safe Bench');
  assert.equal(parsed.recommendedOverrides['perm-app-evolve-stock'], 'auto_allow');
  assert.equal(parsed.recommendedOverrides['perm-hw-flash-lpc'], 'require_confirm');
  assert.equal('perm-ide-write-workspace' in parsed.recommendedOverrides, false);
  assert.equal(DECISION_PATTERN_PRESETS.length >= 4, true);

  const summary = summarizePermissionPolicy(INITIAL_PERMISSION_RULES);
  assert.equal(summary.lockedCount, 2);
  assert.equal(summary.promptDigest.includes('perm-hw-67tb-factory-p3 [HARD_DENY/LOCKED]'), true);
});
