import sys; from PIL import Image
out,cols=sys.argv[1],int(sys.argv[2]); im=[Image.open(f) for f in sys.argv[3:]]; w,h=im[0].size
o=Image.new('RGB',(w*cols,h*((len(im)+cols-1)//cols)))
for i,m in enumerate(im): o.paste(m,(i%cols*w,i//cols*h))
o.save(out)
