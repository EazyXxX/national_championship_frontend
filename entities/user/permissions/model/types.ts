export type Permission = {
 id: string;
 name: string;
 description: string;
};

export type UserPermissions = {
 permissions: Permission[];
 hasPermission: (permissionId: string) => boolean;
};
