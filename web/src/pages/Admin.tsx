// Administration console entry points. Each area lives in pages/admin/ and declares the permission it needs.
export { adminHome } from './admin/common';
export { AdminOverview, AdminUserDetail, AdminUsers, parseClassList } from './admin/Users';
export { AdminRoleEditor, AdminRoles } from './admin/Roles';
export { AdminIntegrations } from './admin/Integrations';
export { AdminAudit, AdminSettingsPage } from './admin/AuditSettings';
