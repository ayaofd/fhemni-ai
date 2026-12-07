
import { NextResponse } from "next/server";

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

    // Chargement dynamique de PDFParse
    const { PDFParse } = await import("pdf-parse");

    const buffer = Buffer.from(await file.arrayBuffer());

    const parser = new PDFParse({
      data: buffer,
    });

    try {
      const result = await parser.getText();

      if (!result.text.trim()) {
        return NextResponse.json(
          { error: "Aucun texte détecté dans le document." },
          { status: 422 }
        );
      }

      return NextResponse.json({
        success: true,
        fileName: file.name,
        text: result.text,
      });

    } finally {
      await parser.destroy();
    }

  } catch (error) {
    console.error("Erreur extraction PDF :", error);

    return NextResponse.json(
      { error: "Impossible de lire le PDF sur le serveur." },
      { status: 500 }
    );
  }
}
