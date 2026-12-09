<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            'pages.view' => ['View pages', 'pages'],
            'pages.create' => ['Create pages', 'pages'],
            'pages.update' => ['Update draft pages', 'pages'],
            'pages.submit_review' => ['Submit pages for review', 'publishing'],
            'pages.approve' => ['Approve page revisions', 'publishing'],
            'pages.publish' => ['Publish approved pages', 'publishing'],
            'pages.archive' => ['Archive pages', 'pages'],
            'content.view' => ['View content entries', 'content'],
            'content.create' => ['Create content entries', 'content'],
            'content.update' => ['Update draft content', 'content'],
            'content.submit_review' => ['Submit content for review', 'publishing'],
            'content.approve' => ['Approve content entries', 'publishing'],
            'content.publish' => ['Publish content entries', 'publishing'],
            'content.archive' => ['Archive content entries', 'content'],
            'media.view' => ['View media library', 'media'],
            'media.upload' => ['Upload media assets', 'media'],
            'media.delete' => ['Delete media assets', 'media'],
            'leads.view' => ['View contact leads', 'leads'],
            'leads.manage' => ['Manage contact leads', 'leads'],
            'trials.view' => ['View free trials', 'trials'],
            'trials.manage' => ['Manage free trials and payments', 'trials'],
            'users.view' => ['View administrators', 'users'],
            'users.create' => ['Create administrators', 'users'],
            'users.update' => ['Update administrators', 'users'],
            'users.assign_roles' => ['Assign roles to administrators', 'users'],
            'seo.view' => ['View SEO settings and redirects', 'seo'],
            'seo.manage' => ['Manage SEO redirects', 'seo'],
            'settings.view' => ['View market and site settings', 'settings'],
            'settings.manage' => ['Manage market and site settings', 'settings'],
            'activity.view' => ['View administrative activity log', 'activity'],
        ];

        $permissionModels = [];
        foreach ($permissions as $slug => [$name, $module]) {
            $permissionModels[$slug] = Permission::query()->firstOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'module' => $module]
            );
        }

        $rolePermissions = [
            'super-admin' => array_keys($permissions),
            'website-administrator' => array_keys($permissions),
            'content-manager' => ['pages.view', 'pages.create', 'pages.update', 'pages.submit_review', 'content.view', 'content.create', 'content.update', 'content.submit_review', 'media.view', 'media.upload'],
            'reviewer' => ['pages.view', 'pages.approve', 'content.view', 'content.approve', 'media.view'],
            'publisher' => ['pages.view', 'pages.publish', 'content.view', 'content.publish', 'media.view'],
            'leads-manager' => ['leads.view', 'leads.manage'],
            'trials-manager' => ['trials.view', 'trials.manage'],
            'media-manager' => ['media.view', 'media.upload', 'media.delete'],
            'seo-manager' => ['seo.view', 'seo.manage', 'pages.view'],
            'market-manager' => ['settings.view', 'settings.manage', 'pages.view'],
            'auditor' => ['activity.view', 'pages.view', 'content.view', 'media.view', 'leads.view'],
        ];

        foreach ($rolePermissions as $slug => $permissionSlugs) {
            $role = Role::query()->firstOrCreate(
                ['slug' => $slug],
                ['name' => str($slug)->replace('-', ' ')->title()->toString()]
            );

            $role->permissions()->syncWithoutDetaching(
                collect($permissionSlugs)->map(fn (string $permission) => $permissionModels[$permission]->id)->all()
            );
        }
    }
}
