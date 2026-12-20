'use client';

import AdminRecordList from '@/components/admin/AdminRecordList';

export default function AdminSocialPostsPage() {
  return (
    <AdminRecordList
      title="Social Posts"
      description="Posts stored in the database"
      endpoint="/admin/social/posts"
      columns={[
        { key: 'caption', label: 'Caption' },
        { key: 'status', label: 'Status' },
        { key: 'createdAt', label: 'Date' },
      ]}
    />
  );
}