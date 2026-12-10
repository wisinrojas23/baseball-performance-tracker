import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://tiaxydiakaznzmspaafp.supabase.co";

const supabaseKey = "sb_publishable_bIY0GANrVir5Lzm8SlJC0Q_UPQJzElq";

export const supabase = createClient(supabaseUrl, supabaseKey);