const SUPABASE_ENABLED = Boolean(
  window.supabase &&
  window.SUPABASE_CONFIG &&
  window.SUPABASE_CONFIG.url &&
  window.SUPABASE_CONFIG.anonKey
);
const SUPABASE_CONFIGURED = Boolean(
  window.SUPABASE_CONFIG?.url &&
  window.SUPABASE_CONFIG?.anonKey 
);

const supabaseClient = SUPABASE_ENABLED
  ? window.supabase.createClient(window.SUPABASE_CONFIG.url, window.SUPABASE_CONFIG.anonKey)
  : null;

const ITEM_IMAGES_BUCKET = "item-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function normalizeApprovalStatus(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "approved") return "Approved";
  if (normalized === "rejected") return "Rejected";
  if (normalized === "pending") return "Pending";
  return "Pending";
}

function reportSupabaseError(error, operation) {
  console.error(`Supabase ${operation} failed:`, error);
  if (typeof showToast === "function") {
    showToast(`Could not ${operation}. Please try again.`);
  }
}

async function getAuthenticatedProfile() {
  if (!supabaseClient) return null;

  const { data: { session }, error: authError } = await supabaseClient.auth.getSession();
  if (authError) throw authError;
  const user = session?.user;
  if (!user) return null;

  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("student_id, full_name, email, department, role, avatar")
    .eq("id", user.id)
    .single();

  if (error) throw error;
  return {
    id: profile.student_id,
    authId: user.id,
    name: profile.full_name,
    email: profile.email,
    department: profile.department,
    role: profile.role,
    avatar: profile.avatar || "assets/images/avatar-placeholder.svg"
  };
}

function itemFromRow(row) {
  return {
    id: String(row.id),
    title: row.title || "",
    subtitle: row.subtitle || "",
    status: String(row.status || "lost").toLowerCase(),
    category: row.category || "Other",
    tag: row.tag || "",
    location: row.location || "",
    locationGroup: row.location_group || "",
    dateText: row.date_text || "",
    timeBucket: row.time_bucket || "24h",
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    image: row.image || "",
    description: row.description || "",
    loggedBy: row.logged_by || "",
    heldAt: row.held_at || "",
    verificationLevel: row.verification_level || "Level 1",
    approvalStatus: normalizeApprovalStatus(row.approval_status),
    approvalNote: row.approval_note || "",
    ownerId: row.owner_id || "",
    authOwnerId: row.user_id || ""
  };
}

function itemToRow(item, authId) {
  return {
    id: String(item.id),
    user_id: item.authOwnerId || authId,
    owner_id: item.ownerId,
    title: item.title,
    subtitle: item.subtitle || "",
    status: String(item.status || "lost").toLowerCase(),
    category: item.category,
    tag: item.tag || "",
    location: item.location,
    location_group: item.locationGroup || "",
    date_text: item.dateText || "",
    time_bucket: item.timeBucket || "24h",
    image: item.image || "",
    description: item.description,
    logged_by: item.loggedBy || "",
    held_at: item.heldAt || "",
    verification_level: item.verificationLevel || "Level 1",
    approval_status: normalizeApprovalStatus(item.approvalStatus || "Pending"),
    approval_note: item.approvalNote || ""
  };
}

async function uploadItemImage(file, authUserId) {
  if (!supabaseClient) {
    throw new Error("Supabase Storage is not available.");
  }
  if (!file) {
    throw new Error("No image file selected.");
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Please upload a JPG, PNG, WebP, or GIF image.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be 5 MB or smaller.");
  }

  let uid = authUserId;
  if (!uid) {
    const { data: { session }, error: authError } = await supabaseClient.auth.getSession();
    if (authError) throw authError;
    uid = session?.user?.id;
  }
  if (!uid) {
    throw new Error("Sign in before uploading an image.");
  }

  const rawExt = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const ext = ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt) ? rawExt : "jpg";
  const filePath = `${uid}/${Date.now()}-${Math.floor(Math.random() * 100000)}.${ext}`;

  const { error: uploadError } = await supabaseClient.storage
    .from(ITEM_IMAGES_BUCKET)
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false
    });

  if (uploadError) {
    if (String(uploadError.message || "").toLowerCase().includes("bucket")) {
      throw new Error("Storage bucket 'item-images' is not configured yet. Please run supabase/migration_storage_and_sync.sql in Supabase SQL Editor.");
    }
    throw uploadError;
  }

  const { data } = supabaseClient.storage
    .from(ITEM_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error("Uploaded image URL could not be retrieved.");
  }

  return data.publicUrl;
}

async function loadRemoteItems() {
  if (!supabaseClient) return null;
  const { data, error } = await supabaseClient
    .from("items")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(itemFromRow);
}

async function createRemoteItem(item) {
  if (!supabaseClient) return null;
  const { data: { session }, error: authError } = await supabaseClient.auth.getSession();
  if (authError) throw authError;
  const user = session?.user;
  if (!user) throw new Error("Sign in before submitting a report.");

  const row = itemToRow({ ...item, approvalStatus: "Pending", approvalNote: "" }, user.id);
  const { data, error } = await supabaseClient
    .from("items")
    .insert(row)
    .select()
    .single();
  if (error) throw error;
  return itemFromRow(data);
}

async function updateRemoteItem(itemId, updates) {
  if (!supabaseClient) return null;
  const payload = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.subtitle !== undefined) payload.subtitle = updates.subtitle;
  if (updates.location !== undefined) payload.location = updates.location;
  if (updates.locationGroup !== undefined) payload.location_group = updates.locationGroup;
  if (updates.status !== undefined) payload.status = String(updates.status).toLowerCase();
  if (updates.description !== undefined) payload.description = updates.description;

  const { data, error } = await supabaseClient
    .from("items")
    .update(payload)
    .eq("id", String(itemId))
    .select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Permission denied or post not found.");
  }
  return itemFromRow(data[0]);
}

async function saveRemoteItemChanges(previousItems, nextItems) {
  if (!supabaseClient) return;
  const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Sign in before saving an item.");

  const previousById = new Map(previousItems.map((item) => [String(item.id), item]));
  const nextById = new Map(nextItems.map((item) => [String(item.id), item]));
  const writes = [];

  for (const [id, item] of nextById) {
    const previous = previousById.get(id);
    if (previous && JSON.stringify(previous) === JSON.stringify(item)) continue;
    if (previous && previous.authOwnerId !== user.id && getCurrentUser().role !== "Admin") continue;
    if (!previous && item.ownerId !== getCurrentUser().id && getCurrentUser().role !== "Admin") continue;
    const row = itemToRow(item, user.id);
    if (previous) {
      delete row.id;
      delete row.user_id;
      if (getCurrentUser().role !== "Admin") {
        delete row.approval_status;
        delete row.approval_note;
      }
      writes.push(supabaseClient.from("items").update(row).eq("id", id));
    } else {
      writes.push(supabaseClient.from("items").insert(row));
    }
  }

  for (const [id, item] of previousById) {
    if (
      !nextById.has(id) &&
      (item.authOwnerId === user.id || getCurrentUser().role === "Admin")
    ) {
      writes.push(supabaseClient.from("items").delete().eq("id", id));
    }
  }

  const results = await Promise.all(writes);
  const failed = results.find((result) => result.error);
  if (failed) throw failed.error;
}

function claimFromRow(row) {
  return {
    id: row.id,
    itemId: row.item_id,
    itemTitle: row.item_title,
    itemImage: row.item_image,
    claimantName: row.claimant_name,
    claimantId: row.claimant_id,
    department: row.department || "",
    description: row.description,
    evidenceName: row.evidence_name,
    status: row.status,
    submittedAt: row.submitted_at,
    adminNote: row.admin_note,
    claimant: `${row.claimant_name} (${row.department})`,
    location: row.location,
    timeAgo: row.submitted_at,
    evidenceImage: row.evidence_image,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : 0
  };
}

async function loadRemoteClaims() {
  if (!supabaseClient) return null;
  const { data, error } = await supabaseClient
    .from("claims")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(claimFromRow);
}

async function loadRemoteClaimedItemIds() {
  if (!supabaseClient) return [];
  const { data: { session }, error: authError } = await supabaseClient.auth.getSession();
  if (authError) throw authError;
  if (!session) return [];

  const { data, error } = await supabaseClient
    .from("claims")
    .select("item_id")
    .eq("user_id", session.user.id)
    .eq("status", "Approved");
  if (error) throw error;
  return (data || []).map((claim) => String(claim.item_id));
}

async function createRemoteClaim(claim, item, user, evidenceImage) {
  if (!supabaseClient) return;
  const { data: { user: authUser }, error: authError } = await supabaseClient.auth.getUser();
  if (authError) throw authError;
  if (!authUser) throw new Error("Sign in before submitting a claim.");

  const { error } = await supabaseClient.from("claims").insert({
    id: claim.id,
    item_id: claim.itemId,
    user_id: authUser.id,
    item_title: claim.itemTitle,
    item_image: claim.itemImage,
    claimant_name: user.name,
    claimant_id: user.id,
    department: user.department,
    location: item.location,
    description: claim.description,
    evidence_name: claim.evidenceName || null,
    evidence_image: evidenceImage || null,
    status: claim.status,
    submitted_at: claim.submittedAt,
    admin_note: claim.adminNote
  });
  if (error) throw error;
}

async function updateRemoteClaim(claimId, status, adminNote) {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("claims")
    .update({ status, admin_note: adminNote })
    .eq("id", claimId)
    .select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Permission denied or claim not found.");
  }
  return claimFromRow(data[0]);
}

async function verifyAdminRole() {
  if (!supabaseClient) return null;
  const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
  if (authError || !user) return null;

  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("student_id, full_name, email, department, role, avatar, created_at")
    .eq("id", user.id)
    .single();

  if (error || !profile) return null;
  return {
    id: profile.student_id,
    authId: user.id,
    name: profile.full_name,
    email: profile.email,
    department: profile.department,
    role: profile.role,
    avatar: profile.avatar || "assets/images/avatar-placeholder.svg",
    createdAt: profile.created_at || null
  };
}

async function loadRemoteProfiles() {
  if (!supabaseClient) return null;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, student_id, full_name, email, department, role, avatar, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => ({
    authId: row.id,
    id: row.student_id,
    name: row.full_name,
    email: row.email,
    department: row.department,
    role: row.role,
    avatar: row.avatar || "assets/images/avatar-placeholder.svg",
    createdAt: row.created_at || null,
    status: "Registered"
  }));
}

async function updateRemoteItemStatus(itemId, status) {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("items")
    .update({ status })
    .eq("id", String(itemId))
    .select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Permission denied or post not found.");
  }
  return itemFromRow(data[0]);
}

async function updateRemoteItemApproval(itemId, approvalStatus, approvalNote) {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("items")
    .update({ approval_status: approvalStatus, approval_note: approvalNote })
    .eq("id", String(itemId))
    .select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Permission denied or post not found.");
  }
  return itemFromRow(data[0]);
}

async function deleteRemoteItem(itemId) {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("items")
    .delete()
    .eq("id", String(itemId))
    .select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Permission denied or post not found.");
  }
  return data[0];
}

async function updateRemoteProfile(profile) {
  if (!supabaseClient) return;
  const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Sign in before updating your profile.");

  const { error } = await supabaseClient
    .from("profiles")
    .update({ full_name: profile.name, department: profile.department })
    .eq("id", user.id);
  if (error) throw error;
}

async function performSignOut(redirectUrl = "index.html") {
  if (SUPABASE_ENABLED && supabaseClient) {
    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        await supabaseClient.auth.signOut({ scope: "local" }).catch(() => {});
      }
    } catch {
      await supabaseClient.auth.signOut({ scope: "local" }).catch(() => {});
    }
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith("sb-") && key.endsWith("-auth-token"))
        .forEach((key) => localStorage.removeItem(key));
    } catch {
      // Ignore storage access errors
    }
  }
  try {
    localStorage.removeItem(STORAGE_KEYS.user);
  } catch {
    // Ignore storage access errors
  }
  window.location.replace(redirectUrl);
}

async function initializeSupabaseData() {
  if (!supabaseClient) {
    if (SUPABASE_CONFIGURED) {
      reportSupabaseError(new Error("Supabase JS SDK did not load."), "connect to Supabase");
    }
    return;
  }
  try {
    const profileTask = getAuthenticatedProfile().then((profile) => {
      if (profile) writeStorage(STORAGE_KEYS.user, profile);
      else localStorage.removeItem(STORAGE_KEYS.user);
      return profile;
    });

    const needsAdminData = Boolean(document.getElementById("adminMain"));
    if (needsAdminData) {
      await profileTask;
      return;
    }

    const needsItems = Boolean(
      document.getElementById("feedGrid") ||
      document.getElementById("searchResultsGrid") ||
      document.getElementById("myPostsList") ||
      document.getElementById("detailTitle") ||
      document.getElementById("profileName")
    );
    const needsResolvedItemAccess = Boolean(
      document.getElementById("feedGrid") ||
      document.getElementById("searchResultsGrid") ||
      document.getElementById("detailTitle")
    );
    const needsClaims = Boolean(
      document.getElementById("myClaimsList") ||
      document.getElementById("profileName")
    );

    const tasks = [];
    if (needsItems) tasks.push(loadRemoteItems().then((items) => { setAppItems(items || []); }));
    if (needsResolvedItemAccess) {
      tasks.push(loadRemoteClaimedItemIds().then(setAppClaimedItemIds));
    }
    if (needsClaims) {
      tasks.push(
        loadRemoteClaims().then(async (claims) => {
          const profile = await profileTask;
          const safeClaims = claims || [];
          setAppClaims(profile ? safeClaims.filter((claim) => claim.claimantId === profile.id) : []);
          setAppAdminClaims(safeClaims);
        })
      );
    }

    await Promise.all([profileTask, ...tasks]);
  } catch (error) {
    reportSupabaseError(error, "load your data");
  }
}
