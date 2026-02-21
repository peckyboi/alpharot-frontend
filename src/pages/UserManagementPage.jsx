import { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";
import { useOutletContext } from "react-router-dom";
import BanModal from "../components/BanModal";

const API_URL = import.meta.env.VITE_API_URL;

export default function UserManagementPage() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [selectedUser, setSelectedUser] = useState(null);
    const [error, setError] = useState(null);
    const { userRole } = useOutletContext();

    const pageSize = 20;

    useEffect(() => {
        fetchUsers();
    }, [currentPage, statusFilter]);

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const response = await fetch(
                `${API_URL}/admin/users?page=${currentPage}&size=${pageSize}&status=${statusFilter}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch users");
            }

            const data = await response.json();
            setUsers(data.users);
            setTotalCount(data.totalCount);
            setTotalPages(data.totalPages);
        } catch (error) {
            console.error("Error fetching users:", error);
            setError("Failed to load users. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleToggleBan = async (userId, reason) => {
        try {
            const auth = getAuth();
            const token = await auth.currentUser.getIdToken();

            const body = reason ? { reason } : {};

            const response = await fetch(
                `${API_URL}/admin/users/${userId}/toggle-ban`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(body),
                }
            );

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to update ban status");
            }

            // Refresh users list
            fetchUsers();
        } catch (error) {
            console.error("Error toggling ban:", error);
            throw error;
        }
    };

    // Check if current user can ban target user
    const canBanUser = (targetUserRole) => {
        const myRole = userRole?.toUpperCase();
        const targetRole = targetUserRole?.toUpperCase();

        if (myRole === "ADMIN") {
            // Admins can ban anyone except other admins
            return targetRole !== "ADMIN";
        } else if (myRole === "MODERATOR") {
            // Moderators can only ban users and contributors
            return targetRole === "USER" || targetRole === "CONTRIBUTOR";
        }
        return false;
    };

    // Get tooltip message for disabled ban button
    const getBanTooltip = (targetUserRole) => {
        const targetRole = targetUserRole?.toUpperCase();
        if (targetRole === "ADMIN") {
            return "You don't have permission to ban/unban this user. Reason: Admin";
        } else if (targetRole === "MODERATOR") {
            return "You don't have permission to ban/unban this user. Reason: Moderator";
        }
        return "";
    };

    const getRoleBadgeColor = (role) => {
        const roleUpper = role?.toUpperCase();
        switch (roleUpper) {
            case "ADMIN":
                return "bg-red-600";
            case "MODERATOR":
                return "bg-orange-600";
            case "CONTRIBUTOR":
                return "bg-purple-600";
            default:
                return "bg-blue-600";
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    const getInitials = (name) => {
        return name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .substring(0, 2);
    };

    const renderPagination = () => {
        const pages = [];
        const maxVisiblePages = 5;
        let startPage = Math.max(0, currentPage - 2);
        let endPage = Math.min(totalPages - 1, startPage + maxVisiblePages - 1);

        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(0, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <button
                    key={i}
                    onClick={() => setCurrentPage(i)}
                    className={`w-10 h-10 rounded ${
                        i === currentPage
                            ? "bg-cyan-accent text-dark-bg font-bold"
                            : "bg-dark-sidebar text-text-secondary hover:bg-dark-hover hover:text-white"
                    }`}
                >
                    {i + 1}
                </button>
            );
        }

        return pages;
    };

    if (loading && users.length === 0) {
        return (
            <div className="flex items-center justify-center h-screen bg-black text-white">
                <p>Loading users...</p>
            </div>
        );
    }

    return (
        <div className="bg-black text-white">
            <div className="p-8">
                {/* Header */}
                <div className="max-w-7xl mx-auto">
                    <h1 className="text-3xl font-bold mb-2">User Management</h1>
                    <p className="text-text-secondary mb-6">
                        All users ({totalCount})
                    </p>

                    {/* Filter */}
                    <div className="mb-6">
                        <label className="text-sm text-text-secondary mr-3">
                            Filter by status:
                        </label>
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(0);
                            }}
                            className="bg-dark-sidebar border border-dark-border text-white px-4 py-2 rounded cursor-pointer focus:outline-none focus:border-cyan-accent"
                        >
                            <option value="ALL">All Users</option>
                            <option value="ACTIVE">Active Only</option>
                            <option value="BANNED">Banned Only</option>
                        </select>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="mb-6 p-4 bg-red-900/20 border border-red-500 rounded-lg">
                            <p className="text-red-400">{error}</p>
                        </div>
                    )}

                    {/* Table Container with Horizontal Scroll */}
                    <div className="bg-dark-sidebar border border-dark-border rounded-lg overflow-x-auto">
                        <table className="w-full">{/* Removed min-w-max, let it be natural width */}
                            <thead className="bg-dark-bg border-b border-dark-border">
                            <tr>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[200px]">
                                    Name
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[150px]">
                                    Username
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[200px]">
                                    Email
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[120px]">
                                    Role
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[100px]">
                                    Status
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[150px]">
                                    Date Joined
                                </th>
                                <th className="text-left px-6 py-4 text-sm font-semibold text-text-secondary min-w-[120px]">
                                    Actions
                                </th>
                            </tr>
                            </thead>
                            <tbody>
                            {users.map((user) => (
                                <tr
                                    key={user.userId}
                                    className="border-b border-dark-border hover:bg-dark-hover transition"
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            {user.profilePictureUrl ? (
                                                <img
                                                    src={user.profilePictureUrl}
                                                    alt={user.name}
                                                    className="w-10 h-10 rounded-full object-cover"
                                                    onError={(e) => {
                                                        // Fallback to initials if image fails to load
                                                        e.target.style.display = 'none';
                                                        e.target.nextElementSibling.style.display = 'flex';
                                                    }}
                                                />
                                            ) : null}
                                            <div
                                                className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm"
                                                style={{ display: user.profilePictureUrl ? 'none' : 'flex' }}
                                            >
                                                {getInitials(user.name || "U")}
                                            </div>
                                            <span className="font-medium">
                                                {user.name}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-text-secondary">
                                        {user.username}
                                    </td>
                                    <td className="px-6 py-4 text-text-secondary">
                                        {user.email}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${getRoleBadgeColor(
                                                user.role
                                            )}`}
                                        >
                                            {user.role?.toLowerCase() || "user"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                                user.isBanned
                                                    ? "bg-red-900 text-red-200"
                                                    : "bg-green-900 text-green-200"
                                            }`}
                                        >
                                            {user.isBanned ? "Banned" : "Active"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-text-secondary">
                                        {formatDate(user.createdAt)}
                                    </td>
                                    <td className="px-6 py-4">
                                        {canBanUser(user.role) ? (
                                            <button
                                                onClick={() => setSelectedUser(user)}
                                                className={`px-4 py-1.5 rounded font-semibold text-sm transition ${
                                                    user.isBanned
                                                        ? "bg-cyan-accent hover:brightness-110 text-dark-bg"
                                                        : "bg-red-600 hover:bg-red-700 text-white"
                                                }`}
                                            >
                                                {user.isBanned ? "Unban" : "Ban"}
                                            </button>
                                        ) : (
                                            <button
                                                disabled
                                                title={getBanTooltip(user.role)}
                                                className="px-4 py-1.5 rounded font-semibold text-sm bg-gray-600 text-gray-400 cursor-not-allowed opacity-50"
                                            >
                                                {user.isBanned ? "Unban" : "Ban"}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>

                        {users.length === 0 && (
                            <div className="text-center py-12 text-text-secondary">
                                No users found
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center gap-2 mt-6">
                            {renderPagination()}
                        </div>
                    )}
                </div>
                {/* End of max-w-7xl */}
            </div>
            {/* End of p-8 wrapper */}

            {/* Ban Modal */}
            {selectedUser && (
                <BanModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onConfirm={handleToggleBan}
                />
            )}
        </div>
    );
}
