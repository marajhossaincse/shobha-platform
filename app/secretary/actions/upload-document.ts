'use server'

import { createServerClient } from '@supabase/ssr'

export async function uploadDocumentAction(formData: FormData) {
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll() {
            return []
          },
          setAll() {},
        },
      }
    )

    const file = formData.get('file') as File
    const documentType = formData.get('documentType') as string
    const companyId = formData.get('companyId') as string
    const uploadedBy = formData.get('uploadedBy') as string

    if (!file || !documentType || !companyId || !uploadedBy) {
      throw Object.assign(new Error('Missing required fields'), { code: 'missing_fields' })
    }

    // Generate unique file name
    const fileExt = file.name.split('.').pop()
    const fileName = `${companyId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`

    // Upload file to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) {
      console.error('Storage upload error:', uploadError)
      throw new Error(`Failed to upload file: ${uploadError.message}`)
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(fileName)

    // Create document record in database
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .insert({
        company_id: companyId,
        document_type: documentType,
        file_name: file.name,
        file_path: fileName,
        file_url: publicUrl,
        file_size: file.size,
        mime_type: file.type,
        uploaded_by: uploadedBy,
        extraction_status: 'pending',
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database insert error:', dbError)
      // Clean up uploaded file if DB insert fails
      await supabase.storage.from('documents').remove([fileName])
      throw new Error(`Failed to save document record: ${dbError.message}`)
    }

    return {
      success: true,
      documentId: document.id,
      message: 'Document uploaded successfully',
    }
  } catch (error: any) {
    console.error('Upload document error:', error)
    // code lets the client show a translated message for known errors.
    return { success: false, error: error.message, code: error.code as string | undefined }
  }
}
