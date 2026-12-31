import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { uploadBufferToCloudinary } from '../src/config/cloudinary.js';

describe('Profile & Cloudinary Integration (BackEnd)', () => {
    it('uploadBufferToCloudinary gracefully handles buffer uploads and returns secure_url', async () => {
        const dummyBuffer = Buffer.from('fake image content');
        const result = await uploadBufferToCloudinary(dummyBuffer);

        assert.ok(result);
        assert.equal(typeof result, 'object');
        assert.ok(result.secure_url);
        assert.match(result.secure_url, /^https?:\/\//);
    });

    it('username format regular expression enforces alphanumeric and underscore constraints', () => {
        const usernameRegex = /^[a-zA-Z0-9_]{3,25}$/;

        // Valid usernames
        assert.ok(usernameRegex.test('algo_master'));
        assert.ok(usernameRegex.test('coder123'));
        assert.ok(usernameRegex.test('John_Doe'));
        assert.ok(usernameRegex.test('dev'));

        // Invalid usernames
        assert.ok(!usernameRegex.test('ab')); // Too short (< 3)
        assert.ok(!usernameRegex.test('this_username_is_way_too_long_for_system')); // Too long (> 25)
        assert.ok(!usernameRegex.test('user@domain')); // Contains @
        assert.ok(!usernameRegex.test('user name')); // Contains space
        assert.ok(!usernameRegex.test('user-name')); // Contains dash
    });
});
