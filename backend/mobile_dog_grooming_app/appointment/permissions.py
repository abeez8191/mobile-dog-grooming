from rest_framework import permissions


class IsAdminForDestructiveMethods(permissions.BasePermission):
    def has_permission(self, request, view):
        # Allow safe methods (GET, HEAD, OPTIONS)
        if request.method in permissions.SAFE_METHODS:
            return True

        # Require admin privileges for destructive methods
        else:
            return request.user and request.user.is_superuser