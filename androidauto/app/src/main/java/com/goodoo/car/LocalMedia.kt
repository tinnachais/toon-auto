package com.goodoo.car

import android.content.Context
import android.net.Uri
import androidx.documentfile.provider.DocumentFile

/**
 * Movie files in the folder picked in Settings → โหมดในรถ → โฟลเดอร์สื่อในเครื่อง
 * (a persisted Storage Access Framework tree), for the "หนังในรถ" list.
 */
object LocalMedia {

    data class File(val name: String, val uri: Uri, val size: Long)

    private val VIDEO_EXT = listOf(".mp4", ".mkv", ".webm", ".mov", ".m4v", ".3gp", ".avi", ".ts")

    fun hasFolder(ctx: Context): Boolean = Config.mediaTreeUri(ctx) != null

    /** Movies in the folder and one level of sub-folders, sorted by name. Empty if none picked. */
    fun movies(ctx: Context, limit: Int = 500): List<File> {
        val tree = Config.mediaTreeUri(ctx)?.let { DocumentFile.fromTreeUri(ctx, Uri.parse(it)) } ?: return emptyList()
        val out = ArrayList<File>()
        fun scan(dir: DocumentFile, depth: Int) {
            val kids = try { dir.listFiles() } catch (_: Exception) { return }
            for (f in kids) {
                if (out.size >= limit) return
                if (f.isDirectory) { if (depth < 1) scan(f, depth + 1); continue }
                val n = f.name ?: continue
                if (VIDEO_EXT.any { n.lowercase().endsWith(it) }) out.add(File(n, f.uri, f.length()))
            }
        }
        scan(tree, 0)
        return out.sortedBy { it.name.lowercase() }
    }

    /** File name without its extension, for titles. */
    fun title(name: String): String = name.substringBeforeLast('.', name)
}
