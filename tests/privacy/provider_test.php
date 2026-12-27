<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace tiny_algorithm\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\approved_userlist;
use core_privacy\local\request\userlist;

/**
 * Tests of the privacy provider of tiny_algorithm.
 *
 * @package    tiny_algorithm
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \tiny_algorithm\privacy\provider
 */
final class provider_test extends \core_privacy\tests\provider_testcase {
    /**
     * The metadata declares the link to the core_ai subsystem.
     */
    public function test_get_metadata(): void {
        $collection = provider::get_metadata(new collection('tiny_algorithm'));
        $items = $collection->get_collection();
        $this->assertCount(1, $items);
        $this->assertSame('core_ai', $items[0]->get_name());
        $this->assertSame('privacy:metadata:core_ai', $items[0]->get_summary());
    }

    /**
     * The plugin keeps no personal data of its own, so contexts and users are empty.
     */
    public function test_no_stored_data(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $context = \context_system::instance();

        $contextlist = provider::get_contexts_for_userid($user->id);
        $this->assertEmpty($contextlist->get_contextids());

        $userlist = new userlist($context, 'tiny_algorithm');
        provider::get_users_in_context($userlist);
        $this->assertEmpty($userlist->get_userids());

        $approved = new approved_contextlist($user, 'tiny_algorithm', [$context->id]);
        provider::export_user_data($approved);
        provider::delete_data_for_user($approved);
        provider::delete_data_for_all_users_in_context($context);
        provider::delete_data_for_users(new approved_userlist($context, 'tiny_algorithm', [$user->id]));
        $this->assertFalse(\core_privacy\local\request\writer::with_context($context)->has_any_data());
    }
}
