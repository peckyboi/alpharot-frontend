import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import BanModal from "../components/BanModal";
import { getAdminUsers, toggleUserBan } from "../services/adminService";
import { Text } from "@/components/retroui/Text";
import { Button } from "@/components/retroui/Button";
import { Label } from "@/components/retroui/Label";
import { Alert } from "@/components/retroui/Alert";
import { Loader } from "@/components/retroui/Loader";
import { Select } from "@/components/retroui/Select";

const ROLE_BADGE = {
    ADMIN: "bg-red-600 text-white",
    MODERATOR: "bg-orange-500 text-white",
    CONTRIBUTOR: "bg-purple-600 text-white",
};
import UserSearchBar from "../components/UserSearchBar";
import { getUsers, toggleBanUser } from "../services/adminService";

export default function UserManagementPage() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [error, setError] = useState(null);
    const { userRole } = useOutletContext();

    const pageSize = 20;

    useEffect(() => {
        fetchUsers();
    }, [currentPage, statusFilter, searchQuery]);

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAdminUsers(currentPage, pageSize, statusFilter);
            setUsers(data.users);
            setTotalCount(data.totalCount);
            setTotalPages(data.totalPages);
            const response = await getUsers({
                page: currentPage,
                size: pageSize,
                status: statusFilter,
                query: searchQuery,
            });

            if (response.status === 200) {
                setUsers(response.data.users);
                setTotalCount(response.data.totalCount);
                setTotalPages(response.data.totalPages);
            } else {
                throw new Error("Failed to fetch users");
            }
        } catch (error) {
            console.error("Error fetching users:", error);
            setError("Failed to load users. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleToggleBan = async (userId, reason) => {
        try {
            const response = await toggleBanUser(userId, reason);
            if (response.status !== 200) {
                throw new Error(response?.response?.data?.error || "Failed to update ban status");
            }
            fetchUsers();
        } catch (error) {
            console.error("Error toggling ban:", error);
            throw error;
        }
    };

    const canBanUser = (targetUserRole) => {
        const myRole = userRole?.toUpperCase();
        const targetRole = targetUserRole?.toUpperCase();
        if (myRole === "ADMIN") return targetRole !== "ADMIN";
        if (myRole === "MODERATOR") return targetRole === "USER" || targetRole === "CONTRIBUTOR";
        return false;
    };

    const getBanTooltip = (targetUserRole) => {
        const targetRole = targetUserRole?.toUpperCase();
        if (targetRole === "ADMIN") return "You don't have permission to ban/unban this user. Reason: Admin";
        if (targetRole === "MODERATOR") return "You don't have permission to ban/unban this user. Reason: Moderator";
        return "";
    };

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    const getInitials = (name) =>
        name.split(" ").map((n) => n[0]).join("").toUpperCase().substring(0, 2);

    const renderPagination = () => {
        const maxVisiblePages = 5;
        let startPage = Math.max(0, currentPage - 2);
        let endPage = Math.min(totalPages - 1, startPage + maxVisiblePages - 1);
        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(0, endPage - maxVisiblePages + 1);
        }

        const pages = [];
        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <Button
                    key={i}
                    variant={i === currentPage ? "default" : "outline"}
                    onClick={() => setCurrentPage(i)}
                    className="w-10 h-10 p-0 justify-center"
                >
                    {i + 1}
                </Button>
            );
        }
        return pages;
    };

    if (loading && users.length === 0) {
        return (
            <main className="flex-1 overflow-y-auto p-8">
                <div className="flex items-center justify-center py-12">
                    <Loader size="lg" />
                </div>
            </main>
        );
    }

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div>
                    <Text as="h2" className="mb-1">User Management</Text>
                    <Text as="p" className="text-muted-foreground">All users ({totalCount})</Text>
                </div>

                {/* Filter */}
                <div className="flex items-center gap-3">
                    <Label>Filter by status:</Label>
                    <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setCurrentPage(0); }}>
                        <Select.Trigger>
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                            <Select.Item value="ALL">All Users</Select.Item>
                            <Select.Item value="ACTIVE">Active Only</Select.Item>
                            <Select.Item value="BANNED">Banned Only</Select.Item>
                        </Select.Content>
                    </Select>
                </div>

                {/* Error */}
                {error && (
                    <Alert status="error">
                        <Alert.Description className="text-red-800">{error}</Alert.Description>
                    </Alert>
                )}

                {/* Table */}
                <div className="rounded border-2 border-black overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-muted border-b-2 border-black">
                            <tr>
                                {["Name", "Username", "Email", "Role", "Status", "Date Joined", "Actions"].map((h) => (
                                    <th key={h} className="text-left px-6 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-background">
                            {users.map((user) => (
                                <tr key={user.userId} className="border-b-2 border-black last:border-b-0 hover:bg-muted transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            {user.profilePictureUrl ? (
                                                <img
                                                    src={user.profilePictureUrl}
                                                    alt={user.name}
                                                    className="w-9 h-9 rounded-full object-cover border-2 border-black"
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                        e.target.nextElementSibling.style.display = 'flex';
                                                    }}
                                                />
                                            ) : null}
                                            <div
                                                className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold text-sm border-2 border-black shrink-0"
                                                style={{ display: user.profilePictureUrl ? 'none' : 'flex' }}
                                            >
                                                {getInitials(user.name || "U")}
                                            </div>
                                            <Text as="p" className="font-medium whitespace-nowrap">{user.name}</Text>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <Text as="p" className="text-sm text-muted-foreground">{user.username}</Text>
                                    </td>
                                    <td className="px-6 py-4">
                                        <Text as="p" className="text-sm text-muted-foreground">{user.email}</Text>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold border border-black ${ROLE_BADGE[user.role?.toUpperCase()] || 'bg-blue-600 text-white'}`}>
                                            {user.role?.toLowerCase() || "user"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${user.isBanned ? 'bg-red-100 border-red-600 text-red-800' : 'bg-green-100 border-green-600 text-green-800'}`}>
                                            {user.isBanned ? "Banned" : "Active"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <Text as="p" className="text-sm text-muted-foreground whitespace-nowrap">{formatDate(user.createdAt)}</Text>
                                    </td>
                                    <td className="px-6 py-4">
                                        {canBanUser(user.role) ? (
                                            <Button
                                                onClick={() => setSelectedUser(user)}
                                                className={`text-sm px-3 py-1 h-auto ${user.isBanned ? '' : 'bg-red-600 hover:bg-red-700 border-red-800 text-white'}`}
                                                variant={user.isBanned ? "default" : undefined}
                                            >
                                                {user.isBanned ? "Unban" : "Ban"}
                                            </Button>
                                        ) : (
                                            <Button
                                                disabled
                                                variant="outline"
                                                title={getBanTooltip(user.role)}
                                                className="text-sm px-3 py-1 h-auto opacity-50 cursor-not-allowed"
                                            >
                                                {user.isBanned ? "Unban" : "Ban"}
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {users.length === 0 && (
                        <div className="text-center py-12">
                            <Text as="p" className="text-muted-foreground">No users found</Text>
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                            disabled={currentPage === 0}
                        >
                            Previous
                        </Button>
                        {renderPagination()}
                        <Button
                            variant="outline"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                            disabled={currentPage === totalPages - 1}
                        >
                            Next
                        </Button>
                    </div>
                )}
            </div>

            {selectedUser && (
                <BanModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onConfirm={handleToggleBan}
                />
            )}
        </main>
    );
}
