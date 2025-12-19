// Shared TypeScript interfaces for the application

export interface TestStatus {
    id: string;
    name: string;
    color: string;
    is_active: boolean;
    sort_order: number;
    created_at: string;
}

export interface Test {
    id: string;
    user_id: string;
    created_at: string;
    test_date: string;
    application: 'SFL' | 'SPL' | 'SCA';
    consecutive_index: number;
    consecutive_code: string;
    description: string;
    status_id: string;
    task_file_path?: string | null;
    task_file_name?: string | null;
    test_name?: string | null;
    test_statuses?: TestStatus; // For joined queries
}

export interface TestImage {
    id: string;
    test_id: string;
    storage_path: string;
    public_url: string;
    created_at: string;
}

export interface TestUpdate {
    id: string;
    test_id: string;
    user_id: string;
    update_type: 'status_change' | 'note' | 'edit' | 'image_added' | 'image_removed';
    old_value: any;
    new_value: any;
    note: string | null;
    created_at: string;
    profiles?: {
        id: string;
        full_name: string | null;
        email: string;
    };
}

export interface TestUpdateImage {
    id: string;
    test_update_id: string;
    storage_path: string;
    public_url: string;
    created_at: string;
}

export interface Profile {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    avatar_url: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface TestChecklistItem {
    id: string;
    test_id: string;
    item_text: string;
    is_completed: boolean;
    sort_order: number;
    created_at: string;
    updated_at: string;
}
