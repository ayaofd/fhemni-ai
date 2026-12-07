
import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier sélectionné." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Veuillez importer un fichier PDF." },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Le fichier dépasse 4 Mo." },
        { status: 400 }
      );
    }

    const buffer = new Uint8Array(
      await file.arrayBuffer()
    );

    const pdf = await getDocumentProxy(buffer);

    try {
      const { text } = await extractText(pdf, {
        mergePages: true,
      });

      if (!text.trim()) {
        return NextResponse.json(
          { error: "Aucun texte détecté dans le PDF." },
          { status: 422 }
        );
      }

      return NextResponse.json({
        success: true,
        fileName: file.name,
        text: text,
      });
    } finally {
  await pdf.cleanup();
}

  } catch (error) {
    console.error("Erreur extraction PDF :", error);

    return NextResponse.json(
      { error: "Impossible de lire le document." },
      { status: 500 }
    );
  }
}
