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
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    status: row.status,
    category: row.category,
    tag: row.tag,
    location: row.location,
    locationGroup: row.location_group,
    dateText: row.date_text,
    timeBucket: row.time_bucket,
    createdAt: new Date(row.created_at).getTime(),
    image: row.image || "",
    description: row.description,
    loggedBy: row.logged_by,
    heldAt: row.held_at,
    verificationLevel: row.verification_level,
    ownerId: row.owner_id,
    authOwnerId: row.user_id
  };
}

function itemToRow(item, authId) {
  return {
    id: String(item.id),
    user_id: item.authOwnerId || authId,
    owner_id: item.ownerId,
    title: item.title,
    subtitle: item.subtitle || "",
    status: item.status,
    category: item.category,
    tag: item.tag || "",
    location: item.location,
    location_group: item.locationGroup || "",
    date_text: item.dateText || "",
    time_bucket: item.timeBucket || "24h",
    image: item.image || null,
    description: item.description,
    logged_by: item.loggedBy || "",
    held_at: item.heldAt || "",
    verification_level: item.verificationLevel || "Level 1"
  };
}

async function loadRemoteItems() {
  if (!supabaseClient) return null;
  const pageSize = 1000;
  const items = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabaseClient
      .from("items")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    items.push(...data.map(itemFromRow));
    if (data.length < pageSize) return items;
  }
}

async function uploadItemPhoto(file, itemId) {
  if (!supabaseClient) throw new Error("Photo uploads require a Supabase connection.");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");

  const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Sign in before uploading a photo.");

  const extension = file.type.split("/")[1].toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${user.id}/${itemId}/${crypto.randomUUID()}${extension ? `.${extension}` : ""}`;
  const { error } = await supabaseClient.storage
    .from("item-photos")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;

  const { data } = supabaseClient.storage.from("item-photos").getPublicUrl(path);
  return { path, url: data.publicUrl };
}

async function removeUploadedItemPhoto(path) {
  if (!supabaseClient || !path) return;
  const { error } = await supabaseClient.storage.from("item-photos").remove([path]);
  if (error) throw error;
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
    description: row.description,
    evidenceName: row.evidence_name,
    status: row.status,
    submittedAt: row.submitted_at,
    adminNote: row.admin_note,
    claimant: `${row.claimant_name} (${row.department})`,
    location: row.location,
    timeAgo: row.submitted_at,
    evidenceImage: row.evidence_image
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
    item_image: claim.itemImage || null,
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
  const { error } = await supabaseClient
    .from("claims")
    .update({ status, admin_note: adminNote })
    .eq("id", claimId);
  if (error) throw error;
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

async function initializeSupabaseData() {
  if (!supabaseClient) {
    if (SUPABASE_CONFIGURED) {
      writeStorage(STORAGE_KEYS.items, []);
      reportSupabaseError(new Error("Supabase JS SDK did not load."), "connect to Supabase");
    }
    return;
  }

  localStorage.removeItem(STORAGE_KEYS.user);
  writeStorage(STORAGE_KEYS.claims, []);
  writeStorage(STORAGE_KEYS.adminClaims, []);

  const isHomePage = Boolean(document.getElementById("feedGrid"));
  const itemLoad = loadRemoteItems()
    .then((items) => writeStorage(STORAGE_KEYS.items, items))
    .catch((error) => {
      writeStorage(STORAGE_KEYS.items, []);
      reportSupabaseError(error, "load item reports");
    });
  const profileLoad = (async () => {
    try {
      const profile = await getAuthenticatedProfile();
      if (!profile) return;
      writeStorage(STORAGE_KEYS.user, profile);
      if (isHomePage) return;

      const claims = await loadRemoteClaims();
      writeStorage(STORAGE_KEYS.claims, claims.filter((claim) => claim.claimantId === profile.id));
      writeStorage(STORAGE_KEYS.adminClaims, claims);
    } catch (error) {
      reportSupabaseError(error, "load your profile and claims");
    }
  })();

  await Promise.all([itemLoad, profileLoad]);
}
