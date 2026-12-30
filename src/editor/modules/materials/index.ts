import type { EditorModule } from '../../core/module';
import { shape } from '../../../pack/shape/materials';
export default { id: 'materials', title: 'Material und Shader', setup(ctx) { ctx.project.section(shape); } } satisfies EditorModule;
