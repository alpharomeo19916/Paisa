import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Static verification of firestore.rules invariants matching security_spec.md.
 */
describe('Firestore security rules invariants', () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

  it('uses rules_version 2 and global default deny', () => {
    expect(rules).toContain("rules_version = '2';");
    expect(rules).toContain('match /{document=**} {');
    expect(rules).toContain('allow read, write: if false;');
  });

  it('requires verified email and strict owner matching for all collections', () => {
    expect(rules).toContain('request.auth.token.email_verified == true');
    expect(rules).toContain('request.auth.uid == userId');
    expect(rules).toContain('allow list: if false;');
    expect(rules).toContain('resource.data.uid == request.auth.uid');
  });

  it('enforces Master Gate, ID validation, strict keys, and server timestamps', () => {
    expect(rules).toContain('hasParentUser(userId)');
    expect(rules).toContain('isValidId(');
    expect(rules).toContain('affectedKeys().hasOnly(');
    expect(rules).toContain('request.time');
  });
});
