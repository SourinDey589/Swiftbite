
"use client";

import { useEffect, useState } from "react";
import Link from "next/link"; 
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { getAllUsers } from "@/data/db";
import type { User } from "@/types";
import { Loader2, ShieldAlert, Users, Edit, Trash2, UserPlus, DollarSign, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";


export default function UserManagementPage() {
  const { user: adminUser, isLoggedIn, loading: authLoading, isAdmin } = useAuth(); // Use isAdmin from context
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!authLoading) {
      if (!isLoggedIn) {
        router.replace("/login?redirect=/admin/users");
      } else if (!isAdmin) { // Check derived isAdmin
        router.replace("/");
      }
    }
  }, [isLoggedIn, authLoading, router, isAdmin]);

  useEffect(() => {
    if (isAdmin) { // Check derived isAdmin
      const fetchUsers = async () => {
        setLoadingUsers(true);
        try {
          const allUsers = await getAllUsers();
          setUsers(allUsers.sort((a,b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()));
        } catch (error) {
          console.error("Failed to fetch users:", error);
          // Add toast notification for error
        } finally {
          setLoadingUsers(false);
        }
      };
      fetchUsers();
    }
  }, [isAdmin]);

  if (authLoading || (isLoggedIn && !isAdmin && loadingUsers)) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading User Management...</p>
      </div>
    );
  }

  if (!isLoggedIn || !isAdmin) {
    return (
      <div className="container flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold text-destructive font-headline">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <Button onClick={() => router.push('/')} className="mt-6">Go to Homepage</Button>
      </div>
    );
  }

  const filteredUsers = users.filter(u => 
    (u.fullName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (u.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (u.phone?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container py-8">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline text-primary flex items-center gap-2">
            <Users className="h-8 w-8" /> User Management
          </h1>
          <p className="text-muted-foreground mt-1">View, search, and manage all user accounts.</p>
        </div>
        <Button asChild>
          <Link href="/admin/users/new">
            <UserPlus className="mr-2 h-4 w-4" /> Add New User
          </Link>
        </Button>
      </header>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>All Users ({filteredUsers.length})</CardTitle>
          <CardDescription>Browse and manage registered users and their roles.</CardDescription>
           <Input 
            type="search" 
            placeholder="Search by name, email, or phone..." 
            className="max-w-sm mt-2"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </CardHeader>
        <CardContent>
          {loadingUsers ? (
             <div className="flex justify-center items-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
             </div>
          ) : filteredUsers.length === 0 ? (
            <p className="text-center text-muted-foreground py-10">No users found matching your search criteria, or no users registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Deliveries</TableHead>
                    <TableHead>Pending Payout</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.uid}>
                      <TableCell className="font-medium">{user.fullName || user.displayName || "N/A"}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={user.role === 'admin' ? 'default' : user.role === 'agent' ? 'secondary' : 'outline'}
                          className="capitalize"
                        >
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                         {user.role === 'agent' ? (
                          <span className="flex items-center gap-1"><ListChecks className="h-4 w-4 text-muted-foreground"/> {user.deliveriesCompleted ?? 0}</span>
                         ) : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {user.role === 'agent' ? (
                          <span className="flex items-center gap-1"><DollarSign className="h-4 w-4 text-green-500"/> ${(user.pendingPayout ?? 0).toFixed(2)}</span>
                        ) : 'N/A'}
                      </TableCell>
                      <TableCell>{user.createdAt ? format(new Date(user.createdAt), "PP") : "N/A"}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="sm" className="hover:border-primary" asChild>
                          <Link href={`/admin/users/${user.uid}/edit`}>
                            <Edit className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Edit</span>
                          </Link>
                        </Button>
                        <Button variant="destructive" size="sm" className="hover:bg-destructive/80" disabled> {/* Delete user is complex, disabling for now */}
                          <Trash2 className="h-4 w-4 mr-1 md:mr-2" /> <span className="hidden md:inline">Delete</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
