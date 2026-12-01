export async function preparePhoto(file) { if (!file)
    return ''; if (!file.type.startsWith('image/'))
    throw new Error('Selecione uma imagem.'); const url = URL.createObjectURL(file); try {
    const img = new Image();
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error('Formato de imagem não suportado.')); img.src = url; });
    const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [.84, .7, .55, .4, .25]) {
        const data = canvas.toDataURL('image/jpeg', q);
        if (data.length < 550000)
            return data;
    }
    throw new Error('Imagem muito grande. Escolha outra foto.');
}
finally {
    URL.revokeObjectURL(url);
} }
